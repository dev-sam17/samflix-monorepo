const pathMap: Record<string, string> = {
  "/media/movies/test": "/mnt/HOME_NAS/Storage3/Movies/test-movies",
  "/media/series/test": "/mnt/HOME_NAS/Storage3/Web Series/test-series",
  "/media/movies/anime": "/mnt/HOME_NAS/Storage3/Movies/Anime Movies",
  "/media/movies/bollywood": "/mnt/HOME_NAS/Storage3/Movies/Bollywood",
  "/media/movies/hollywood": "/mnt/HOME_NAS/Storage3/Movies/Hollywood",
  "/media/movies/korean": "/mnt/HOME_NAS/Storage3/Movies/Korean Movies",
  "/media/movies/south": "/mnt/HOME_NAS/Storage3/Movies/South Action",
  "/media/series/hindi": "/mnt/HOME_NAS/Storage3/Web Series/Hindi",
};

export function parseFilePath(filePath: string): string {
  // Check if the file path starts with any of the keys in pathMap
  for (const basePath in pathMap) {
    if (filePath.startsWith(basePath)) {
      // Replace the base path with the mapped path
      const mappedPath = pathMap[basePath];
      if (mappedPath) {
        return filePath.replace(basePath, mappedPath);
      }
    }
  }
  return filePath;
}
