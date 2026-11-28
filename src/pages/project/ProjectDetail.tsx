import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ProjectGallery } from '@/components/home/ProjectGallery';
import { database } from '@/lib/database';
import { getProjectById } from '@/lib/storage';
import { isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

const pageBackground = 'min-h-screen bg-background bg-site-gradient';
const pageContainer = 'mx-auto max-w-6xl px-5 pb-6 sm:px-8';

function formatDate(date: string) {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(date);
  return match ? `${match[1]}年${Number(match[2])}月` : date;
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const configured = isSupabaseConfigured();
  const { data, isPending, isError } = useQuery({
    queryKey: ['public-project', id],
    queryFn: () => id ? database.getPublicProjectById(id) : null,
    enabled: configured && Boolean(id),
    retry: false,
  });
  const localProject = !configured && id ? getProjectById(id) : undefined;
  const project = configured ? data : localProject?.isPublic ? localProject : undefined;
  const loading = configured && Boolean(id) && isPending;
  const pageTitle = project?.name;

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | 项目详情` : '项目详情 | 动态个人主页';
    window.scrollTo(0, 0);
  }, [id, pageTitle]);

  const projectNav = (
    <nav aria-label="项目导航" className="flex min-h-14 items-center justify-between gap-4 border-b border-primary/20 text-sm">
      <Link to="/#core-project" className="inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        返回项目
      </Link>
      <Link to="/" className="inline-flex min-h-11 items-center font-medium text-muted hover:text-foreground">
        个人主页
      </Link>
    </nav>
  );

  if (!project) {
    return (
      <div className={pageBackground}>
        <main className={pageContainer}>
          {projectNav}
          <h1 className="mt-6 text-2xl font-semibold" role={loading ? 'status' : undefined}>
            {loading ? '正在加载项目…' : isError ? '暂时无法加载项目' : '项目未公开或不存在'}
          </h1>
        </main>
      </div>
    );
  }

  const result = project.result?.trim() || '';
  const summary = project.summary?.trim() || '';
  const [name, ...descriptorParts] = project.name.split('｜');
  const descriptor = descriptorParts.join('｜').trim();
  const dates = [...new Set([project.startDate, project.endDate].filter(Boolean).map(formatDate))].join(' 至 ');
  const hasImages = project.images.length > 0;
  const links = [
    { label: '在线演示', url: project.demoUrl },
    { label: 'GitHub', url: project.githubUrl },
    { label: '作品链接', url: project.portfolioUrl },
  ].filter(link => link.url?.trim());
  const process = [
    { label: '项目目标', values: [project.situation, project.task] },
    { label: '实现过程', values: [project.action] },
    { label: '下一步', values: [project.reflection] },
  ].flatMap(({ label, values }) => {
    const text = [...new Set(values.map(value => value?.trim()).filter(value => value && value !== summary && value !== result))].join(' ');
    return text ? [{ label, text }] : [];
  });

  return (
    <div className={pageBackground}>
      <main className={pageContainer}>
        {projectNav}
        <article className="space-y-5 pt-6 sm:pt-7 lg:space-y-7">
          <header className="space-y-2.5">
            <h1 aria-label={project.name} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-balance break-words">
              <span className="max-w-full font-display text-[clamp(2rem,5vw,3.5rem)] font-bold leading-none tracking-tight">
                {descriptor && name.trim() ? name.trim() : project.name}
              </span>
              {descriptor && name.trim() && (
                <span className="max-w-full text-[clamp(1.05rem,2.3vw,1.55rem)] font-semibold leading-snug text-foreground/80">
                  {descriptor}
                </span>
              )}
            </h1>
            {Boolean(project.role || dates) && (
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
                {project.role && <span>{project.role}</span>}
                {project.role && dates && <span aria-hidden="true">·</span>}
                {dates && <span>{dates}</span>}
              </p>
            )}
            {summary && summary !== result && (
              <p className="max-w-4xl break-words text-[0.9375rem] leading-relaxed text-muted-foreground sm:text-base">
                {summary}
              </p>
            )}
          </header>

          {(result || hasImages) && (
            <div
              data-project-feature
              className={cn(
                'isolate grid overflow-hidden rounded-[1.25rem] border border-primary/20 bg-surface',
                result && hasImages && 'min-[700px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]',
              )}
            >
              {result && (
                <section
                  aria-labelledby="project-result"
                  className="flex flex-col justify-center bg-gradient-to-br from-accent-soft to-surface-2 px-5 py-6 sm:px-6 lg:px-8"
                >
                  <h2 id="project-result" className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
                    <span aria-hidden="true" className="h-px w-5 bg-primary/60" />
                    项目成果
                  </h2>
                  <p className="max-w-2xl whitespace-pre-line break-words text-[clamp(1rem,2vw,1.3rem)] font-medium leading-relaxed">
                    {result}
                  </p>
                </section>
              )}
              {hasImages && (
                <div className={cn(
                  'editorial-grid min-w-0 px-5 py-4 sm:px-6 sm:py-5',
                  result && 'border-t border-primary/20 min-[700px]:border-l min-[700px]:border-t-0',
                )}>
                  <ProjectGallery project={project} />
                </div>
              )}
            </div>
          )}

          {process.length > 0 && (
            <section aria-label="项目过程与下一步">
              <ol className="flex flex-col divide-y divide-primary/20 border-t border-primary/20 min-[700px]:flex-row min-[700px]:divide-x min-[700px]:divide-y-0">
                {process.map(({ label, text }, index) => (
                  <li key={label} className="min-w-0 flex-1 py-3.5 min-[700px]:px-5 first:min-[700px]:pl-0 last:min-[700px]:pr-0 lg:px-7">
                    <h2 className="flex items-baseline gap-2.5 text-sm font-semibold">
                      <span aria-hidden="true" className="font-mono text-xs font-medium text-primary">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {label}
                    </h2>
                    <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                      {text}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(project.keywords.length > 0 || links.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-primary/20 pt-2">
              {project.keywords.length > 0 && (
                <p className="break-words text-xs text-muted">{[...new Set(project.keywords)].join(' / ')}</p>
              )}
              {links.length > 0 && (
                <div className="flex flex-wrap gap-x-5">
                  {links.map(({ label, url }) => (
                    <a
                      key={label}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      {label}
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
