import { useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProjectImageUrls } from '@/hooks/useProjectImageUrls';
import {
  MAX_IMAGE_CAPTION_LENGTH,
  MAX_PROJECT_IMAGES,
  uploadProjectImage,
} from '@/lib/projectImages';

type ProjectImageEditorProps = {
  images: string[];
  captions: string[];
  disabled: boolean;
  onChange: (images: string[], captions: string[]) => void;
  onUploadingChange: (uploading: boolean) => void;
};

export function ProjectImageEditor({
  images,
  captions,
  disabled,
  onChange,
  onUploadingChange,
}: ProjectImageEditorProps) {
  const { urls, isLoading } = useProjectImageUrls(images);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const full = images.length >= MAX_PROJECT_IMAGES;
  const entries = images.map((image, index) => ({ image, caption: captions[index] ?? '' }));

  const updateEntries = (next: typeof entries) => {
    onChange(next.map(({ image }) => image), next.map(({ caption }) => caption));
  };

  const move = (from: number, to: number) => {
    const next = [...entries];
    [next[from], next[to]] = [next[to], next[from]];
    updateEntries(next);
  };

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setError('');
    if (files.length + images.length > MAX_PROJECT_IMAGES) {
      setError(`每个项目最多添加 ${MAX_PROJECT_IMAGES} 张图片。`);
      return;
    }

    setUploading(true);
    onUploadingChange(true);
    try {
      const results = await Promise.allSettled(files.map(uploadProjectImage));
      const additions = results.flatMap(result => result.status === 'fulfilled'
        ? [{ image: result.value, caption: '' }]
        : []);
      if (additions.length) updateEntries([...entries, ...additions]);
      setError(results.flatMap((result, index) => result.status === 'rejected'
        ? [`${files[index].name}：${result.reason instanceof Error ? result.reason.message : '上传失败。'}`]
        : []).join(' '));
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  };

  return (
    <fieldset disabled={disabled || uploading} className="min-w-0 space-y-3 rounded-lg border p-4">
      <legend className="px-1 text-sm font-medium">项目配图</legend>
      <p className="text-sm text-muted-foreground">
        图片只放在项目详情页。建议先放一张能说明成果的图，再补界面或过程图。
      </p>
      <Label htmlFor="project-image-upload">选择图片（{images.length}/{MAX_PROJECT_IMAGES}）</Label>
      <Input
        id="project-image-upload"
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        disabled={full}
        aria-describedby="project-image-formats"
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          void upload(files);
        }}
      />
      <p id="project-image-formats" className="text-xs text-muted-foreground">
        支持 JPG、PNG、WebP，单张最多 5 MB。保存项目后，配图才会按项目的公开设置展示。
      </p>
      {uploading && <p role="status" className="text-sm">正在上传图片…</p>}
      {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}

      {entries.map(({ image, caption }, index) => (
        <div key={`${image}-${index}`} className="flex flex-wrap items-center gap-3 rounded-md border p-2">
          <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded bg-secondary text-center text-xs text-muted-foreground">
            {urls[index] ? (
              <img
                src={urls[index]}
                alt={`第 ${index + 1} 张图的预览`}
                className="h-full w-full rounded object-contain"
                referrerPolicy="no-referrer"
              />
            ) : isLoading ? '加载中' : '无预览'}
          </div>
          <div className="min-w-32 flex-1">
            <Label htmlFor={`project-image-caption-${index}`}>第 {index + 1} 张图的图注</Label>
            <Input
              id={`project-image-caption-${index}`}
              value={caption}
              placeholder="可选，例如：室内真机抓屏"
              maxLength={MAX_IMAGE_CAPTION_LENGTH}
              className="mt-1"
              onChange={event => {
                const value = event.currentTarget.value;
                updateEntries(entries.map((entry, i) => i === index ? { ...entry, caption: value } : entry));
              }}
            />
          </div>
          <div className="flex gap-1">
            <Button type="button" size="icon" variant="ghost" disabled={index === 0}
              aria-label={`上移第 ${index + 1} 张图`} onClick={() => move(index, index - 1)}>
              <ArrowUp className="size-4" />
            </Button>
            <Button type="button" size="icon" variant="ghost" disabled={index === entries.length - 1}
              aria-label={`下移第 ${index + 1} 张图`} onClick={() => move(index, index + 1)}>
              <ArrowDown className="size-4" />
            </Button>
            <Button type="button" size="icon" variant="ghost"
              aria-label={`移除第 ${index + 1} 张图`} onClick={() => updateEntries(entries.filter((_, i) => i !== index))}>
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      ))}
    </fieldset>
  );
}
