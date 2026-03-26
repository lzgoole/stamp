"""Image to SVG API - Request/Response Models and Endpoints"""

from fastapi import APIRouter, HTTPException, status, BackgroundTasks, Depends
from pydantic import BaseModel, HttpUrl, Field, ConfigDict
from typing import Optional, Literal
from app.plugins.plugin_manager import plugin_manager
from app.api.deps import verify_api_key
import uuid

router = APIRouter()


# Request/Response Models

class VectorizeRequest(BaseModel):
    """Image vectorization request"""
    url: HttpUrl
    output_format: Literal['svg', 'eps', 'dxf', 'pdf'] = Field(
        'svg',
        description='Output vector format'
    )
    preset: Literal['logo', 'icon', 'illustration', 'simple'] = Field(
        'logo',
        description='Vectorization preset for different image types'
    )
    color_count: Optional[int] = Field(
        None,
        ge=2,
        le=32,
        description='Number of colors (2-32), None for auto'
    )
    threshold: Optional[int] = Field(
        None,
        ge=0,
        le=255,
        description='Binary threshold (0-255), used for simple preset'
    )
    invert: Optional[bool] = Field(
        None,
        description='Invert foreground/background for simple preset'
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "url": "https://example.com/logo.png",
                "output_format": "svg",
                "preset": "logo"
            }
        }
    )


class VectorizeResponse(BaseModel):
    """Vectorization response"""
    success: bool
    taskId: Optional[str] = None
    resultUrl: Optional[str] = None
    originalUrl: str
    error: Optional[str] = None


class TaskStatusResponse(BaseModel):
    """Task status response"""
    taskId: str
    status: Literal['pending', 'processing', 'completed', 'failed']
    progress: int = 0
    resultUrl: Optional[str] = None
    error: Optional[str] = None
    request: Optional[dict] = None


# Task Manager (shared across requests)

class TaskManager:
    """Simple in-memory task manager"""

    def __init__(self):
        self._tasks = {}

    async def create_task(self, task_id: str, data: dict):
        """Create a new task"""
        self._tasks[task_id] = data

    async def get_task(self, task_id: str):
        """Get task by ID"""
        return self._tasks.get(task_id)

    async def update_status(self, task_id: str, **kwargs):
        """Update task status"""
        if task_id in self._tasks:
            self._tasks[task_id].update(kwargs)


task_manager = TaskManager()


# Background Task

async def process_vectorization_task(task_id: str, request: VectorizeRequest):
    """Process image vectorization in background"""
    try:
        await task_manager.update_status(task_id, status='processing', progress=0)

        plugin = plugin_manager.get("image-to-svg")
        if not plugin:
            raise Exception("Plugin not found")

        result = await plugin.process({
            'url': str(request.url),
            'output_format': request.output_format,
            'preset': request.preset,
            'color_count': request.color_count,
            'threshold': request.threshold,
            'invert': request.invert,
        })

        await task_manager.update_status(
            task_id,
            status='completed',
            progress=100,
            result_url=result.get('data', {}).get('url')
        )

    except Exception as e:
        await task_manager.update_status(
            task_id,
            status='failed',
            error=str(e)
        )


# API Endpoints

@router.post(
    "/vectorize",
    response_model=VectorizeResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Convert image to SVG/vector format"
)
async def vectorize_image(
    request: VectorizeRequest,
    background_tasks: BackgroundTasks,
    authorized: bool = Depends(verify_api_key)
):
    """Submit image vectorization task"""

    # Create task
    task_id = str(uuid.uuid4())
    await task_manager.create_task(task_id, {
        'status': 'pending',
        'progress': 0,
        'original_url': str(request.url),
        'request': request.model_dump()
    })

    # Add background task
    background_tasks.add_task(process_vectorization_task, task_id, request)

    return VectorizeResponse(
        success=True,
        taskId=task_id,
        originalUrl=str(request.url)
    )


@router.get(
    "/status/{task_id}",
    response_model=TaskStatusResponse,
    summary="Get vectorization task status"
)
async def get_status(
    task_id: str,
    authorized: bool = Depends(verify_api_key)
):
    """Get task status"""

    task = await task_manager.get_task(task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    return TaskStatusResponse(
        taskId=task_id,
        status=task['status'],
        progress=task.get('progress', 0),
        resultUrl=task.get('result_url'),
        error=task.get('error'),
        request=task.get('request')
    )


@router.post(
    "/batch-vectorize",
    response_model=dict,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Batch convert multiple images"
)
async def batch_vectorize(
    requests: list[VectorizeRequest],
    background_tasks: BackgroundTasks,
    authorized: bool = Depends(verify_api_key)
):
    """Batch vectorize up to 50 images"""

    if len(requests) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 50 images per batch"
        )

    task_ids = []
    for request in requests:
        task_id = str(uuid.uuid4())
        task_ids.append(task_id)

        await task_manager.create_task(task_id, {
            'status': 'pending',
            'progress': 0,
            'original_url': str(request.url)
        })

        background_tasks.add_task(process_vectorization_task, task_id, request)

    return {
        "success": True,
        "taskIds": task_ids,
        "count": len(task_ids)
    }
