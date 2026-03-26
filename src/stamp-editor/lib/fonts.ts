/**
 * 预设字体（与 fuzzy-link-maker 一致，仅 Web 安全字体）
 */
export type FontOption = {
  label: string;
  value: string;
};

export const PRESET_FONTS: FontOption[] = [
  { label: 'Arial', value: 'Arial' },
  { label: 'Helvetica', value: 'Helvetica' },
  { label: 'Times New Roman', value: 'Times New Roman' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Garamond', value: 'Garamond' },
  { label: 'Palatino Linotype', value: 'Palatino Linotype' },
  { label: 'Book Antiqua', value: 'Book Antiqua' },
  { label: 'Verdana', value: 'Verdana' },
  { label: 'Tahoma', value: 'Tahoma' },
  { label: 'Trebuchet MS', value: 'Trebuchet MS' },
  { label: 'Segoe UI', value: 'Segoe UI' },
  { label: 'Calibri', value: 'Calibri' },
  { label: 'Cambria', value: 'Cambria' },
  { label: 'Century Gothic', value: 'Century Gothic' },
  { label: 'Franklin Gothic Medium', value: 'Franklin Gothic Medium' },
  { label: 'Gill Sans', value: 'Gill Sans' },
  { label: 'Impact', value: 'Impact' },
  { label: 'Rockwell', value: 'Rockwell' },
  { label: 'Copperplate', value: 'Copperplate' },
  { label: 'Brush Script MT', value: 'Brush Script MT' },
  { label: 'Comic Sans MS', value: 'Comic Sans MS' },
  { label: 'Courier New', value: 'Courier New' },
  { label: 'Consolas', value: 'Consolas' },
  { label: 'Monaco', value: 'Monaco' },
  { label: 'Lucida Console', value: 'Lucida Console' },
  { label: 'Lucida Sans Unicode', value: 'Lucida Sans Unicode' },
];
