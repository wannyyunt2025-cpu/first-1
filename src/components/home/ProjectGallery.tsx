import { ArrowUpRight } from 'lucide-react';
import { useProjectImageUrls } from '@/hooks/useProjectImageUrls';
import { cn } from '@/lib/utils';
import type { Project } from '@/types';

export function ProjectGallery({ project }: { project: Project }) {
  const { urls, isLoading } = useProjectImageUrls(project.images);
  const images = urls.flatMap((url, index) =>
    url ? [{ url, index, caption: project.imageCaptions?.[index]?.trim() }] : [],
  );

  return (
    <section aria-label="项目实图" className="mx-auto min-w-0 max-w-[34rem]">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold">项目实图</h2>
        {images.length > 0 && <p className="text-xs text-muted-foreground">点图查看原图</p>}
      </div>
      {images.length > 0 ? (
        <div className={cn(
          'grid items-start gap-x-3 gap-y-5 sm:gap-x-4',
          images.length === 2 ? 'grid-cols-[minmax(0,1fr)_minmax(0,2fr)]' : images.length > 1 && 'grid-cols-2',
        )}>
          {images.map(({ url, index, caption }) => (
            <a
              key={index}
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label={`在新标签页查看第 ${index + 1} 张原图`}
              className="group block min-w-0 rounded-lg outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            >
              <figure>
                <img
                  src={url}
                  alt={`${project.name} · 图 ${index + 1}`}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  referrerPolicy="no-referrer"
                  className="block h-auto max-h-80 max-w-full rounded-md border border-border/70 object-contain object-left-top transition-opacity group-hover:opacity-90"
                />
                <figcaption className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                  <span className="min-w-0 break-words">{caption || `图 ${index + 1}`}</span>
                  <ArrowUpRight className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                </figcaption>
              </figure>
            </a>
          ))}
        </div>
      ) : (
        <div className="border-b py-6 text-sm text-muted" role="status">
          {isLoading ? '正在加载项目图片…' : '暂时无法加载项目图片'}
        </div>
      )}
    </section>
  );
}
