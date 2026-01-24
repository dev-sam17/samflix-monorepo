'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Calendar, Tv } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { api, clientApi } from '@/lib/api';
import type { TvSeries, Episode } from '@/lib/types';
import { TranscodeStatus } from '@/lib/types';
import SeasonSection from './seasonSection';
import { SeriesProgressButton, SeriesPlayer } from './SeriesProgressButton';
import { useParams } from 'next/navigation';
import { useApiUrl } from '@/contexts/api-url-context';
import { useUser } from '@clerk/nextjs';
import { SwipeableCarousel } from '@/components/swipeable-carousel';
import { MediaCard } from '@/components/media-card';
import { useApiWithContext } from '@/hooks/use-api-with-context';

function RecommendationCarousel({ series }: { series: TvSeries }) {
  // Get series from the same genres
  const { data: recommendedSeries } = useApiWithContext(
    (baseUrl) => () => {
      if (!series.genres || series.genres.length === 0) {
        return Promise.resolve({
          data: [],
          meta: { page: 1, limit: 0, total: 0, totalPages: 0 },
        });
      }
      // Use the first genre to get recommendations
      const genre = series.genres[0];
      return api.client.series.getAll({
        baseUrl,
        limit: 20,
        genre,
        sortBy: 'rating',
        sortOrder: 'desc',
      });
    },
    [series.genres]
  );

  // Filter out the current series, only show completed series
  const filteredSeries = (recommendedSeries?.data || []).filter(
    (s: TvSeries) =>
      s.id !== series.id &&
      s.episodes.some((ep) => ep.transcodeStatus === TranscodeStatus.COMPLETED)
  );

  if (filteredSeries.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4 mt-8">
      <h2 className="text-xl md:text-2xl font-bold text-white">More Like This</h2>
      <SwipeableCarousel>
        {filteredSeries.map((recSeries: TvSeries) => (
          <MediaCard key={recSeries.id} item={recSeries} type="series" />
        ))}
      </SwipeableCarousel>
    </div>
  );
}

export default function SeriesDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [series, setSeries] = useState<TvSeries | null>(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [seriesProgress, setSeriesProgress] = useState<{
    tmdbId: string;
    currentTime: number;
  } | null>(null);
  const { apiBaseUrl } = useApiUrl();
  const { user } = useUser();

  // Fetch series data
  useEffect(() => {
    const fetchSeries = async () => {
      if (!apiBaseUrl) return;
      const data = await api.client.series.getById(id, apiBaseUrl);
      setSeries(data);
    };
    fetchSeries();
  }, [id, apiBaseUrl]);

  // Fetch series progress
  useEffect(() => {
    const fetchProgress = async () => {
      if (!user || !series?.id || !apiBaseUrl) return;
      try {
        const progress = await clientApi.progress.getSeriesProgress(apiBaseUrl, user.id, series.id);
        if (progress) {
          setSeriesProgress(progress);
        }
      } catch (error) {
        console.error('Error fetching series progress:', error);
      }
    };
    fetchProgress();
  }, [user, series?.id, apiBaseUrl]);

  const handlePlayerOpen = useCallback((episode: Episode) => {
    setCurrentEpisode(episode);
    setIsPlayerOpen(true);
  }, []);

  const handlePlayerClose = useCallback(() => {
    setIsPlayerOpen(false);
    setCurrentEpisode(null);
  }, []);

  // Get next episode
  const getNextEpisode = useCallback(() => {
    if (!currentEpisode || !series) return null;

    const allEpisodes = series.episodes
      .filter((ep) => ep.transcodeStatus === 'COMPLETED')
      .sort((a, b) => {
        if (a.seasonNumber !== b.seasonNumber) {
          return a.seasonNumber - b.seasonNumber;
        }
        return a.episodeNumber - b.episodeNumber;
      });

    const currentIndex = allEpisodes.findIndex((ep) => ep.id === currentEpisode.id);

    if (currentIndex === -1 || currentIndex === allEpisodes.length - 1) {
      return null;
    }

    return allEpisodes[currentIndex + 1];
  }, [currentEpisode, series]);

  const handlePlayNextEpisode = useCallback(() => {
    const nextEpisode = getNextEpisode();
    if (nextEpisode) {
      setCurrentEpisode(nextEpisode);
      setSeriesProgress(null); // Reset progress for new episode
    }
  }, [getNextEpisode]);

  const handleTimeUpdate = useCallback(
    async (currentTime: number) => {
      if (!user || !currentEpisode || !series?.id || !apiBaseUrl) return;
      try {
        await clientApi.progress.saveSeriesProgress(
          apiBaseUrl,
          user.id,
          series.id,
          currentEpisode.id.toString(),
          currentTime
        );
      } catch (error) {
        console.error('Error saving series progress:', error);
      }
    },
    [user, currentEpisode, series?.id, apiBaseUrl]
  );

  if (!series) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="space-y-6">
            {/* Hero Skeleton */}
            <div className="h-[50vh] md:h-[60vh] bg-gray-800 animate-pulse rounded-lg" />

            {/* Content Skeleton */}
            <div className="space-y-4">
              <div className="h-8 bg-gray-800 animate-pulse rounded w-3/4" />
              <div className="h-4 bg-gray-800 animate-pulse rounded w-1/2" />
              <div className="h-32 bg-gray-800 animate-pulse rounded" />

              {/* Stats Skeleton */}
              <div className="grid grid-cols-3 gap-4">
                <div className="h-24 bg-gray-800 animate-pulse rounded" />
                <div className="h-24 bg-gray-800 animate-pulse rounded" />
                <div className="h-24 bg-gray-800 animate-pulse rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalEpisodes = series.episodes.length;

  // Calculate seasons from episodes
  const seasons = Array.from(new Set(series.episodes.map((ep) => ep.seasonNumber)))
    .sort((a, b) => a - b)
    .map((seasonNumber) => ({
      seasonNumber,
      episodes: series.episodes.filter((ep) => ep.seasonNumber === seasonNumber),
    }));

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Video Player Section - Shows when playing */}
      {isPlayerOpen && currentEpisode && (
        <SeriesPlayer
          series={series}
          episode={currentEpisode}
          onBack={handlePlayerClose}
          initialTime={seriesProgress?.currentTime || 0}
          onTimeUpdate={handleTimeUpdate}
          nextEpisode={getNextEpisode()}
          onPlayNext={handlePlayNextEpisode}
        />
      )}

      {/* Hero Section - Hidden when player is open */}
      {!isPlayerOpen && (
        <>
          <div className="relative h-[50vh] md:h-[60vh] overflow-hidden">
            <Image
              src={api.utils.getTmdbImageUrl(series.backdropPath || '', 'original')}
              alt={series.title}
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/50 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

            {/* Back Button */}
            <div className="absolute top-6 left-6 z-20">
              <Link href="/series">
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-black/50 border-gray-600 text-white hover:bg-black/70 backdrop-blur-sm"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Series
                </Button>
              </Link>
            </div>
          </div>

          <div className="container mx-auto px-4 -mt-20 md:-mt-32 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Poster - Hidden on mobile, visible on desktop */}
              <div className="hidden lg:block lg:col-span-1">
                <div className="aspect-[2/3] relative rounded-lg overflow-hidden shadow-2xl max-w-[300px] mx-auto">
                  <Image
                    src={
                      series.posterPath
                        ? api.utils.getTmdbImageUrl(series.posterPath, 'w300')
                        : '/placeholder.svg'
                    }
                    alt={series.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </div>

              {/* Details - Full width on mobile, 2/3 width on desktop */}
              <div className="lg:col-span-2 space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-sm text-gray-300 flex-wrap">
                    <Badge className="bg-red-600 text-white border-red-600">
                      <Tv className="w-3 h-3 mr-1" />
                      TV Series
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {series.firstAirDate
                          ? new Date(series.firstAirDate).getFullYear()
                          : 'Unknown'}
                      </span>
                      {series.lastAirDate && (
                        <>
                          <span>-</span>
                          <span>{new Date(series.lastAirDate).getFullYear()}</span>
                        </>
                      )}
                    </div>
                    <Badge
                      className={
                        series.status === 'Ended'
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-green-600 text-white border-green-600'
                      }
                    >
                      {series.status}
                    </Badge>
                  </div>

                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white">
                    {series.title}
                  </h1>

                  <div className="flex gap-2 flex-wrap">
                    {series.genres.map((genre) => (
                      <Badge
                        key={genre}
                        variant="outline"
                        className="border-gray-600 text-gray-300 hover:border-red-500 hover:text-red-400 transition-colors"
                      >
                        {genre}
                      </Badge>
                    ))}
                  </div>

                  <p className="text-gray-300 text-base md:text-lg leading-relaxed">
                    {series.overview}
                  </p>

                  <SeriesProgressButton series={series} onPlayerOpen={handlePlayerOpen} />
                </div>

                {/* Series Stats */}
                <div className="grid grid-cols-3 gap-3 md:gap-4">
                  <Card className="bg-gray-900/50 border-gray-800 hover:border-red-500/30 transition-colors">
                    <CardContent className="p-3 md:p-4 text-center">
                      <div className="text-xl md:text-2xl font-bold text-red-400">
                        {seasons.length}
                      </div>
                      <div className="text-xs md:text-sm text-gray-400">Seasons</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-900/50 border-gray-800 hover:border-red-500/30 transition-colors">
                    <CardContent className="p-3 md:p-4 text-center">
                      <div className="text-xl md:text-2xl font-bold text-red-400">
                        {totalEpisodes}
                      </div>
                      <div className="text-xs md:text-sm text-gray-400">Episodes</div>
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-900/50 border-gray-800 hover:border-red-500/30 transition-colors">
                    <CardContent className="p-3 md:p-4 text-center">
                      <div className="text-xl md:text-2xl font-bold text-red-400">
                        {series.firstAirDate ? new Date(series.firstAirDate).getFullYear() : 'N/A'}
                      </div>
                      <div className="text-xs md:text-sm text-gray-400">First Aired</div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>

            {/* Episodes Section */}
            <div className="mt-8 md:mt-12">
              <Tabs defaultValue="episodes" className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-gray-900/50 border border-gray-800">
                  <TabsTrigger
                    value="episodes"
                    className="data-[state=active]:bg-red-600 data-[state=active]:text-white"
                  >
                    Episodes
                  </TabsTrigger>
                  <TabsTrigger
                    value="details"
                    className="data-[state=active]:bg-red-600 data-[state=active]:text-white"
                  >
                    Details
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="episodes" className="mt-6">
                  <div className="space-y-6 mb-10">
                    <h2 className="text-2xl font-bold text-white">Episodes</h2>
                    <div className="space-y-4">
                      {seasons.map((season) => (
                        <SeasonSection
                          key={season.seasonNumber}
                          season={season}
                          onPlayClick={handlePlayerOpen}
                        />
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="mt-6">
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold text-white">Series Details</h2>
                    <Card className="bg-gray-900/50 border-gray-800 hover:border-red-500/30 transition-colors">
                      <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <h3 className="text-lg font-semibold text-white mb-4">Information</h3>
                            <div className="space-y-3">
                              <div>
                                <div className="text-sm text-gray-400">First Air Date</div>
                                <div className="text-white">
                                  {series.firstAirDate
                                    ? new Date(series.firstAirDate).toLocaleDateString()
                                    : 'Unknown'}
                                </div>
                              </div>
                              {series.lastAirDate && (
                                <div>
                                  <div className="text-sm text-gray-400">Last Air Date</div>
                                  <div className="text-white">
                                    {new Date(series.lastAirDate).toLocaleDateString()}
                                  </div>
                                </div>
                              )}
                              <div>
                                <div className="text-sm text-gray-400">Status</div>
                                <Badge
                                  className={
                                    series.status === 'Ended'
                                      ? 'bg-red-600 text-white border-red-600'
                                      : 'bg-green-600 text-white border-green-600'
                                  }
                                >
                                  {series.status}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-white mb-4">Genres</h3>
                            <div className="flex gap-2 flex-wrap">
                              {series.genres.map((genre) => (
                                <Badge
                                  key={genre}
                                  variant="outline"
                                  className="border-gray-600 text-gray-300 hover:border-red-500 hover:text-red-400 transition-colors"
                                >
                                  {genre}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Recommendations Section - Outside container for full width */}
          <div className="container mx-auto px-4 pb-8 mt-8">
            <RecommendationCarousel series={series} />
          </div>
        </>
      )}
    </div>
  );
}
