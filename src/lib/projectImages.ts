import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const BUCKET = 'project-images';
const STORAGE_PREFIX = `storage://${BUCKET}/`;
const MAX_BYTES = 5 * 1024 * 1024;
const EXTENSIONS: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MAX_PROJECT_IMAGES = 6;
export const MAX_IMAGE_CAPTION_LENGTH = 140;

export async function uploadProjectImage(file: File): Promise<string> {
  const extension = EXTENSIONS[file.type];
  if (!extension) throw new Error('只支持 JPG、PNG 和 WebP。');
  if (!file.size || file.size > MAX_BYTES) throw new Error('图片必须大于 0 KB 且不超过 5 MB。');
  if (!isSupabaseConfigured()) throw new Error('项目配图存储尚未配置。');

  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
  });
  if (error) {
    console.error('上传项目图片失败:', error);
    if (/bucket.*not found/i.test(error.message)) throw new Error('项目配图存储尚未启用。');
    throw new Error('上传失败，请检查管理员权限或网络后重试。');
  }
  return STORAGE_PREFIX + path;
}

export function existingProjectImageUrl(image: string): string | undefined {
  try {
    const url = new URL(image, window.location.origin);
    if (!image.trim() || !['https:', 'http:'].includes(url.protocol)) return;
    return url.href;
  } catch {
    return;
  }
}

export async function resolveProjectStorageImages(images: string[]) {
  const paths = Array.from(new Set(images
    .filter(image => image.startsWith(STORAGE_PREFIX))
    .map(image => image.slice(STORAGE_PREFIX.length))
    .filter(Boolean)));
  if (!paths.length || !isSupabaseConfigured()) return {};

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 300);
  if (error) throw error;
  return Object.fromEntries(data.flatMap(({ path, signedUrl, error }) =>
    path && signedUrl && !error ? [[STORAGE_PREFIX + path, signedUrl]] : [],
  ));
}
