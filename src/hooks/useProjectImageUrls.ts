import { useEffect, useState } from 'react';
import { existingProjectImageUrl, resolveProjectStorageImages } from '@/lib/projectImages';

export function useProjectImageUrls(images: string[]) {
  const [signed, setSigned] = useState<{
    images: string[];
    urls: Record<string, string>;
  }>();

  useEffect(() => {
    let active = true;
    resolveProjectStorageImages(images).then(
      urls => { if (active) setSigned({ images, urls }); },
      error => {
        console.error('读取项目图片失败:', error);
        if (active) setSigned({ images, urls: {} });
      },
    );
    return () => { active = false; };
  }, [images]);

  return {
    urls: images.map(image => existingProjectImageUrl(image) ?? (
      signed?.images === images ? signed.urls[image] : undefined
    )),
    isLoading: signed?.images !== images,
  };
}
