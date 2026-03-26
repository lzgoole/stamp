/**
 * 剪贴画元数据与路径加载（与 fuzzy-link-maker-main 同步）
 * 运行时从 public/clipart/{category}/{id}.svg 加载
 */
export interface ClipartItem {
  id: string;
  label: string;
  category: string;
  filled?: boolean;
  paths: string[];
}

export const CLIPART_CATEGORIES = [
  'Sport',
  'Business',
  'Nature',
  'Animal',
  'Education',
  'Medical',
  'Food',
  'Transport',
  'Music',
  'Holiday',
  'Symbols',
];

/** 默认展示的分类，先只加载该分类以减少首屏/打开 Image 时的延迟 */
export const DEFAULT_CLIPART_CATEGORY = CLIPART_CATEGORIES[0];

export const CLIPART_META: Omit<ClipartItem, 'paths'>[] = [
  { id: 'football', label: 'Football', category: 'Sport', filled: true },
  { id: 'trophy', label: 'Trophy', category: 'Sport', filled: true },
  { id: 'medal', label: 'Medal', category: 'Sport' },
  { id: 'basketball', label: 'Basketball', category: 'Sport' },
  { id: 'tennis', label: 'Tennis', category: 'Sport' },
  { id: 'flag', label: 'Flag', category: 'Sport' },
  { id: 'cycling', label: 'Cycling', category: 'Sport' },
  { id: 'dumbbell', label: 'Dumbbell', category: 'Sport' },
  { id: 'target', label: 'Target', category: 'Sport' },
  { id: 'briefcase', label: 'Briefcase', category: 'Business' },
  { id: 'chart', label: 'Chart', category: 'Business' },
  { id: 'handshake', label: 'Handshake', category: 'Business' },
  { id: 'stamp-seal', label: 'Seal', category: 'Business', filled: true },
  { id: 'diamond', label: 'Diamond', category: 'Business' },
  { id: 'crown', label: 'Crown', category: 'Business', filled: true },
  { id: 'building', label: 'Building', category: 'Business' },
  { id: 'calculator', label: 'Calculator', category: 'Business' },
  { id: 'clock', label: 'Clock', category: 'Business' },
  { id: 'house', label: 'House', category: 'Business' },
  { id: 'document', label: 'Document', category: 'Business' },
  { id: 'history', label: 'History', category: 'Business' },
  { id: 'database', label: 'Database', category: 'Business' },
  { id: 'email', label: 'Email', category: 'Business' },
  { id: 'website', label: 'Website', category: 'Business' },
  { id: 'tree', label: 'Tree', category: 'Nature' },
  { id: 'flower', label: 'Flower', category: 'Nature' },
  { id: 'sun', label: 'Sun', category: 'Nature' },
  { id: 'leaf', label: 'Leaf', category: 'Nature' },
  { id: 'mountain', label: 'Mountain', category: 'Nature' },
  { id: 'wave', label: 'Wave', category: 'Nature' },
  { id: 'rose', label: 'Rose', category: 'Nature' },
  { id: 'compass', label: 'Compass', category: 'Nature' },
  { id: 'paw', label: 'Paw', category: 'Nature' },
  { id: 'pine-tree', label: 'Pine Tree', category: 'Nature' },
  { id: 'raindrop', label: 'Raindrop', category: 'Nature' },
  { id: 'tulip', label: 'Tulip', category: 'Nature' },
  { id: 'dog', label: 'Dog', category: 'Animal' },
  { id: 'cat', label: 'Cat', category: 'Animal' },
  { id: 'bird', label: 'Bird', category: 'Animal' },
  { id: 'bear', label: 'Bear', category: 'Animal' },
  { id: 'owl', label: 'Owl', category: 'Animal' },
  { id: 'fish', label: 'Fish', category: 'Animal' },
  { id: 'lion', label: 'Lion', category: 'Animal' },
  { id: 'elephant', label: 'Elephant', category: 'Animal' },
  { id: 'butterfly', label: 'Butterfly', category: 'Animal' },
  { id: 'eagle', label: 'Eagle', category: 'Animal' },
  { id: 'book', label: 'Book', category: 'Education' },
  { id: 'graduation', label: 'Graduation', category: 'Education' },
  { id: 'pencil', label: 'Pencil', category: 'Education' },
  { id: 'globe', label: 'Globe', category: 'Education' },
  { id: 'microscope', label: 'Microscope', category: 'Education' },
  { id: 'atom', label: 'Atom', category: 'Education' },
  { id: 'cube', label: 'Cube', category: 'Education' },
  { id: 'geometry', label: 'Geometry', category: 'Education' },
  { id: 'lamp', label: 'Lamp', category: 'Education' },
  { id: 'notebook', label: 'Notebook', category: 'Education' },
  { id: 'clipboard', label: 'Clipboard', category: 'Education' },
  { id: 'calendar', label: 'Calendar', category: 'Education' },
  { id: 'world', label: 'World', category: 'Education' },
  { id: 'heartbeat', label: 'Heartbeat', category: 'Medical' },
  { id: 'cross-med', label: 'Cross', category: 'Medical', filled: true },
  { id: 'pill', label: 'Pill', category: 'Medical' },
  { id: 'stethoscope', label: 'Stethoscope', category: 'Medical' },
  { id: 'dna', label: 'DNA', category: 'Medical' },
  { id: 'caduceus', label: 'Caduceus', category: 'Medical' },
  { id: 'hospital', label: 'Hospital', category: 'Medical' },
  { id: 'heart-pulse', label: 'Heart Pulse', category: 'Medical', filled: true },
  { id: 'coffee', label: 'Coffee', category: 'Food' },
  { id: 'utensils', label: 'Utensils', category: 'Food' },
  { id: 'cake', label: 'Cake', category: 'Food' },
  { id: 'apple', label: 'Apple', category: 'Food', filled: true },
  { id: 'wine', label: 'Wine', category: 'Food' },
  { id: 'cooking-pot', label: 'Cooking Pot', category: 'Food' },
  { id: 'beer', label: 'Beer', category: 'Food' },
  { id: 'bottle', label: 'Bottle', category: 'Food' },
  { id: 'soda', label: 'Soda', category: 'Food' },
  { id: 'car', label: 'Car', category: 'Transport' },
  { id: 'plane', label: 'Plane', category: 'Transport' },
  { id: 'ship', label: 'Ship', category: 'Transport' },
  { id: 'rocket', label: 'Rocket', category: 'Transport' },
  { id: 'bicycle', label: 'Bicycle', category: 'Transport' },
  { id: 'sailboat', label: 'Sailboat', category: 'Transport' },
  { id: 'helicopter', label: 'Helicopter', category: 'Transport' },
  { id: 'train', label: 'Train', category: 'Transport' },
  { id: 'bus', label: 'Bus', category: 'Transport' },
  { id: 'submarine', label: 'Submarine', category: 'Transport' },
  { id: 'heart', label: 'Heart', category: 'Symbols', filled: true },
  { id: 'star-sym', label: 'Star', category: 'Symbols', filled: true },
  { id: 'peace', label: 'Peace', category: 'Symbols' },
  { id: 'yin-yang', label: 'Yin Yang', category: 'Symbols' },
  { id: 'infinity', label: 'Infinity', category: 'Symbols' },
  { id: 'lightning', label: 'Lightning', category: 'Symbols', filled: true },
  { id: 'shield', label: 'Shield', category: 'Symbols' },
  { id: 'anchor', label: 'Anchor', category: 'Symbols' },
  { id: 'thumbs-up', label: 'Thumbs Up', category: 'Symbols' },
  { id: 'star-outline', label: 'Star Outline', category: 'Symbols' },
  { id: 'checkmark', label: 'Checkmark', category: 'Symbols' },
  { id: 'cross-mark', label: 'Cross Mark', category: 'Symbols' },
  { id: 'smiley', label: 'Smiley', category: 'Symbols' },
  { id: 'sparkle', label: 'Sparkle', category: 'Symbols' },
  { id: 'gem', label: 'Gem', category: 'Symbols' },
  { id: 'flame', label: 'Flame', category: 'Symbols' },
  { id: 'compass-rose', label: 'Compass Rose', category: 'Symbols' },
  { id: 'play-circle', label: 'Play', category: 'Symbols' },
  { id: 'user', label: 'User', category: 'Symbols' },
  { id: 'person', label: 'Person', category: 'Symbols' },
  { id: 'badge-star', label: 'Badge Star', category: 'Symbols' },
  { id: 'shield-check', label: 'Shield Check', category: 'Symbols' },
  { id: 'chat', label: 'Chat', category: 'Symbols' },
  { id: 'location', label: 'Location', category: 'Symbols' },
  { id: 'gear-sym', label: 'Gear', category: 'Symbols' },
  { id: 'hot-air', label: 'Hot Air', category: 'Symbols' },
  { id: 'flag-banner', label: 'Flag Banner', category: 'Symbols' },
  { id: 'spiral', label: 'Spiral', category: 'Symbols' },
  { id: 'music-note', label: 'Music Note', category: 'Music' },
  { id: 'double-note', label: 'Double Note', category: 'Music' },
  { id: 'headphones', label: 'Headphones', category: 'Music' },
  { id: 'drum', label: 'Drum', category: 'Music' },
  { id: 'speaker', label: 'Speaker', category: 'Music' },
  { id: 'volume', label: 'Volume', category: 'Music' },
  { id: 'guitar', label: 'Guitar', category: 'Music' },
  { id: 'treble-clef', label: 'Treble Clef', category: 'Music' },
  { id: 'staff', label: 'Staff', category: 'Music' },
  { id: 'piano', label: 'Piano', category: 'Music' },
  { id: 'keyboard', label: 'Keyboard', category: 'Music' },
  { id: 'metronome', label: 'Metronome', category: 'Music' },
  { id: 'microphone', label: 'Microphone', category: 'Music' },
  { id: 'snowflake', label: 'Snowflake', category: 'Holiday' },
  { id: 'xmas-star', label: 'Xmas Star', category: 'Holiday' },
  { id: 'xmas-tree', label: 'Xmas Tree', category: 'Holiday' },
  { id: 'gift', label: 'Gift', category: 'Holiday' },
  { id: 'valentine', label: 'Valentine', category: 'Holiday' },
  { id: 'pumpkin', label: 'Pumpkin', category: 'Holiday' },
  { id: 'fireworks', label: 'Fireworks', category: 'Holiday' },
  { id: 'angel', label: 'Angel', category: 'Holiday' },
  { id: 'bell', label: 'Bell', category: 'Holiday' },
  { id: 'snowman', label: 'Snowman', category: 'Holiday' },
  { id: 'candy-cane', label: 'Candy Cane', category: 'Holiday' },
  { id: 'ornament', label: 'Ornament', category: 'Holiday' },
  { id: 'stocking', label: 'Stocking', category: 'Holiday' },
  { id: 'party', label: 'Party', category: 'Holiday' },
  { id: 'wreath', label: 'Wreath', category: 'Holiday' },
  { id: 'lock', label: 'Lock', category: 'Holiday' },
  { id: 'figure-eight', label: 'Figure Eight', category: 'Holiday' },
  { id: 'house-xmas', label: 'Xmas House', category: 'Holiday' },
];

const pathCache = new Map<string, string[]>();

function parseSvgPaths(svgText: string): string[] {
  const paths: string[] = [];
  const regex = /\bd="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(svgText)) !== null) {
    paths.push(match[1]);
  }
  return paths;
}

export async function loadClipartPaths(id: string, category: string): Promise<string[]> {
  const cacheKey = `${category}/${id}`;
  if (pathCache.has(cacheKey)) return pathCache.get(cacheKey)!;
  try {
    const res = await fetch(`/clipart/${category}/${id}.svg`);
    const text = await res.text();
    const paths = parseSvgPaths(text);
    pathCache.set(cacheKey, paths);
    return paths;
  } catch {
    return [];
  }
}

const PRELOAD_BATCH_SIZE = 4;

/**
 * 预加载某一分类的剪贴画路径；分批请求，避免同时请求过多造成延迟。
 */
export async function preloadCategory(category: string): Promise<void> {
  const items = CLIPART_META.filter((m) => m.category === category);
  for (let i = 0; i < items.length; i += PRELOAD_BATCH_SIZE) {
    const batch = items.slice(i, i + PRELOAD_BATCH_SIZE);
    await Promise.all(batch.map((item) => loadClipartPaths(item.id, item.category)));
  }
}

/** 仅预加载默认分类（如 Sport），用于首屏或 Image 面板默认展示，减少同时加载量 */
export function preloadDefaultCategory(): void {
  preloadCategory(DEFAULT_CLIPART_CATEGORY);
}

export function getClipartByCategory(category: string): ClipartItem[] {
  return CLIPART_META.filter((item) => item.category === category).map((item) => ({
    ...item,
    paths: pathCache.get(`${item.category}/${item.id}`) || [],
  }));
}

export function getClipartById(id: string): ClipartItem | undefined {
  const meta = CLIPART_META.find((m) => m.id === id);
  if (!meta) return undefined;
  return { ...meta, paths: pathCache.get(`${meta.category}/${meta.id}`) || [] };
}

/** @deprecated 会同时加载所有分类导致延迟，请改用 preloadDefaultCategory + 切换分类时 preloadCategory */
export async function initClipart(): Promise<void> {
  await Promise.all(CLIPART_CATEGORIES.map(preloadCategory));
}
