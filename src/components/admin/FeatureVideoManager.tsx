'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Script from 'next/script';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, Play, X } from 'lucide-react';
import Toast from '@/components/ui/Toast';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

declare global {
  interface Window {
    cloudinary: any;
  }
}

interface FeatureVideo {
  id: string;
  videoUrl: string;
  thumbnailUrl?: string;
  duration?: number;
  isActive: boolean;
}

export default function FeatureVideoManager() {
  const [videos, setVideos] = useState<FeatureVideo[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [selectedVideo, setSelectedVideo] = useState<FeatureVideo | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [newVideo, setNewVideo] = useState({
    isActive: true,
  });
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [isScriptLoading, setIsScriptLoading] = useState(false);
  const [scriptError, setScriptError] = useState(false);

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const response = await fetch('/api/feature-videos');
      const data = await response.json();
      if (data.success) {
        setVideos(data.videos);
      } else {
        throw new Error(data.error || 'Failed to fetch videos');
      }
    } catch (error: any) {
      showToastMessage(error.message || 'Error fetching videos', 'error');
    }
  };

  const initializeCloudinaryWidget = useCallback(() => {
    if (typeof window === 'undefined' || !isScriptLoaded || scriptError) {
      if (scriptError) {
        showToastMessage('Failed to load Cloudinary script. Please refresh the page.', 'error');
      }
      return null;
    }

    if (!window.cloudinary) {
      showToastMessage('Cloudinary is not available. Please check your internet connection.', 'error');
      return null;
    }

    const widget = window.cloudinary.createUploadWidget(
      {
        cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
        uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
        sources: ['local', 'url'],
        resourceType: 'video',
        multiple: false,
        maxFileSize: 104857600,
        styles: {
          palette: {
            window: '#F5F5F5',
            sourceBg: '#FFFFFF',
            windowBorder: '#90A0B3',
            tabIcon: '#0078FF',
            inactiveTabIcon: '#69778A',
            menuIcons: '#0078FF',
            link: '#0078FF',
            action: '#0078FF',
            inProgress: '#0078FF',
            complete: '#20B832',
            error: '#EA2727',
            textDark: '#000000',
            textLight: '#FFFFFF'
          }
        }
      },
      async (error: any, result: any) => {
        if (!error && result && result.event === 'success') {
          const videoUrl = result.info.secure_url;
          const thumbnailUrl = result.info.thumbnail_url;
          const duration = Math.round(result.info.duration);
          await handleVideoUploadSuccess(videoUrl, thumbnailUrl, duration);
        }
        if (error) {
          console.error('Cloudinary widget error:', error);
          showToastMessage(`Upload error: ${error.message || 'Unknown error occurred'}`, 'error');
        }
        if (result && result.event === 'abort') {
          showToastMessage('Upload was cancelled', 'error');
        }
      }
    );

    return widget;
  }, [isScriptLoaded, scriptError]);

  const handleVideoUploadSuccess = async (videoUrl: string, thumbnailUrl: string, duration: number) => {
    try {
      const response = await fetch('/api/feature-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newVideo,
          videoUrl,
          thumbnailUrl,
          duration
        })
      });

      const data = await response.json();
      if (data.success) {
        await fetchVideos();
        setNewVideo({ isActive: true });
        showToastMessage('Video added successfully', 'success');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      showToastMessage(error.message || 'Error adding video', 'error');
    }
  };

  const handleDeleteVideo = async (id: string) => {
    try {
      if (!window.confirm('Are you sure you want to delete this video?')) return;

      const response = await fetch('/api/feature-videos', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });

      const data = await response.json();
      if (data.success) {
        await fetchVideos();
        showToastMessage('Video deleted successfully', 'success');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      showToastMessage(error.message || 'Error deleting video', 'error');
    }
  };

  const handleToggleActive = async (video: FeatureVideo) => {
    try {
      const response = await fetch('/api/feature-videos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...video,
          isActive: !video.isActive
        })
      });

      const data = await response.json();
      if (data.success) {
        await fetchVideos();
        showToastMessage('Video status updated successfully', 'success');
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      showToastMessage(error.message || 'Error updating video status', 'error');
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  };

  const openUploadWidget = () => {
    // Show loading state
    if (!isScriptLoaded && !scriptError) {
      setIsScriptLoading(true);
      showToastMessage('Loading upload widget...', 'success');
      return;
    }

    if (scriptError) {
      showToastMessage('Upload widget failed to load. Please refresh the page and try again.', 'error');
      return;
    }

    const widget = initializeCloudinaryWidget();
    if (widget) {
      widget.open();
    } else {
      showToastMessage('Failed to initialize upload widget. Please try again.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    openUploadWidget();
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handlePlayVideo = (video: FeatureVideo) => {
    setSelectedVideo(video);
    setIsVideoModalOpen(true);
  };

  // Handle body scroll locking when modal opens/closes
  useEffect(() => {
    if (isVideoModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isVideoModalOpen]);

  const closeVideoModal = () => {
    setIsVideoModalOpen(false);
    setSelectedVideo(null);
  };

  // Handle ESC key press to close modal
  useEffect(() => {
    const handleEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVideoModalOpen) {
        closeVideoModal();
      }
    };

    if (isVideoModalOpen) {
      window.addEventListener('keydown', handleEscKey);
    }

    return () => {
      window.removeEventListener('keydown', handleEscKey);
      // Ensure body scroll is re-enabled when component unmounts
      if (isVideoModalOpen) {
        document.body.style.overflow = 'unset';
      }
    };
  }, [isVideoModalOpen]);

  // Close modal when clicking outside the video
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeVideoModal();
    }
  };

  return (
    <div className="space-y-6">
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          show={showToast}
          onClose={() => setShowToast(false)}
        />
      )}

      <Script
        src="https://upload-widget.cloudinary.com/global/all.js"
        onLoad={() => {
          setIsScriptLoaded(true);
          setIsScriptLoading(false);
          setScriptError(false);
        }}
        onError={() => {
          setIsScriptLoading(false);
          setScriptError(true);
          showToastMessage('Failed to load Cloudinary upload widget. Please check your internet connection and try again.', 'error');
        }}
        onReady={() => {
          setIsScriptLoaded(true);
          setIsScriptLoading(false);
        }}
      />

      {/* Video Modal */}
      {isVideoModalOpen && selectedVideo && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90 backdrop-blur-sm"
          onClick={handleBackdropClick}
        >
          <div className="relative w-full max-w-4xl mx-4">
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-12 right-0 text-white hover:text-gray-300 hover:bg-white/20 rounded-full w-10 h-10 transition-all duration-200"
              onClick={closeVideoModal}
            >
              <X className="w-6 h-6" />
            </Button>
            <div className="relative w-full rounded-xl overflow-hidden shadow-2xl" style={{ paddingBottom: '177.78%' }}>
              <iframe
                src={`${selectedVideo.videoUrl}?autoplay=1`}
                className="absolute inset-0 w-full h-full"
                allow="autoplay; fullscreen"
                allowFullScreen
              />
            </div>
            <div className="absolute -bottom-12 left-0 right-0 text-center">
              <p className="text-white/80 text-sm animate-pulse">Click outside or press ESC to close</p>
            </div>
          </div>
        </div>
      )}

      <Card className="bg-gradient-to-br from-white to-gray-50 shadow-lg border-0">
        <CardHeader>
          <CardTitle className='text-gray-900 text-xl font-bold'>Add New Feature Video</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-2 bg-gray-100 p-3 rounded-lg">
              <Switch
                checked={newVideo.isActive}
                className="bg-blue-500 data-[state=checked]:bg-green-500"
                onCheckedChange={(checked) => setNewVideo({ ...newVideo, isActive: checked })}
              />
              <span className='text-gray-700 font-medium'>Active Status</span>
            </div>
            <Button 
              onClick={openUploadWidget} 
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-semibold py-6 rounded-lg transition-all duration-300 transform hover:scale-[1.02] shadow-md"
              disabled={isScriptLoading}
            >
              {isScriptLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Loading Widget...
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 mr-2" /> Upload Video
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {videos.map((video) => (
          <Card key={video.id} className="overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border-0">
            <CardContent className="p-0">
              <div 
                className="relative rounded-t-xl overflow-hidden cursor-pointer group"
                style={{ paddingBottom: '177.78%' }}
                onClick={() => handlePlayVideo(video)}
              >
                {video.thumbnailUrl && (
                  <Image
                    src={video.thumbnailUrl}
                    alt="Feature video thumbnail"
                    fill
                    className="object-cover"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 group-hover:bg-opacity-50 transition-all duration-300">
                  <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-full p-4 group-hover:scale-110 transition-transform duration-300">
                    <Play className="w-8 h-8 text-white opacity-75" />
                  </div>
                </div>
                <div className="absolute top-3 right-3 bg-black bg-opacity-50 text-white text-xs font-semibold px-2 py-1 rounded-full">
                  {video.isActive ? 'ACTIVE' : 'INACTIVE'}
                </div>
                {video.duration && (
                  <div className="absolute bottom-3 left-3 bg-black bg-opacity-70 text-white text-xs font-medium px-2 py-1 rounded">
                    {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${video.isActive ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    <span className={`text-sm font-medium ${video.isActive ? 'text-green-600' : 'text-gray-500'}`}>
                      {video.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex justify-between items-center">
                  <Button
                    variant="destructive"
                    size="sm"
                    className='bg-red-500 hover:bg-red-600 text-white rounded-lg px-3 py-2 h-auto transition-colors duration-300'
                    onClick={() => handleDeleteVideo(video.id)}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Delete
                  </Button>
                  <Switch
                    checked={video.isActive}
                    className={`data-[state=checked]:bg-green-500 ${video.isActive ? 'bg-green-500' : 'bg-gray-300'}`}
                    onCheckedChange={() => handleToggleActive(video)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}