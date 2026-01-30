import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, ChevronDown, User, Edit, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/services/api";
import brainIcon from "@/assets/ai-brain.png";


export function ChatArea({ messages, onSendMessage, onEditMessage, onCheckStatus, isLoading }) {
  const [inputValue, setInputValue] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoThumbnail, setVideoThumbnail] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const { toast } = useToast();

  const handleSubmit = () => {
    if (!selectedFile) return;

    // Pass along the generated thumbnail (blob URL) so the message can show an image preview
    onSendMessage("", selectedFile, videoThumbnail || undefined);
    setInputValue("");
    setSelectedFile(null);
    setVideoThumbnail(null);
  };

  const generateVideoThumbnail = (file) => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);

      video.onloadedmetadata = () => {
        video.currentTime = 1; // Seek to 1 second
      };

      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          resolve(blob);
          URL.revokeObjectURL(url);
        }, 'image/jpeg', 0.7);
      };

      video.onerror = () => {
        resolve(null);
        URL.revokeObjectURL(url);
      };

      video.src = url;
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setSelectedFile(file);

        // Generate thumbnail
        try {
          const thumbnail = await generateVideoThumbnail(file);
          if (thumbnail) {
            setVideoThumbnail(URL.createObjectURL(thumbnail));
          }
        } catch (error) {
          console.error('Error generating thumbnail:', error);
          setVideoThumbnail(null);
        }
      } else {
        toast({
          title: "Invalid file type",
          description: "Please select a video file.",
          variant: "destructive"
        });
      }
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setVideoThumbnail(null);
  };

  const handleEdit = (messageId, currentContent) => {
    setEditingMessageId(messageId);
    setEditValue(currentContent);
  };

  const handleSaveEdit = (messageId) => {
    onEditMessage(messageId, editValue);
    setEditingMessageId(null);
    setEditValue("");
  };

  const handleDownload = async (jobId, type) => {
    try {
      await api.downloadFile(jobId, type);

      // Show download complete notification
      toast({
        title: "Download Complete",
        description: `${type.toUpperCase()} file downloaded successfully.`,
        duration: 3000,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download file. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (videoThumbnail) {
        URL.revokeObjectURL(videoThumbnail);
      }
    };
  }, [videoThumbnail]);

  return (
    <div className="flex-1 flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl  text-foreground  font-bold">New Chat</h1>
            {selectedFile && (
              <div className="flex items-center gap-1 bg-muted px-2 py-1 rounded-full">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-xs text-muted-foreground">File selected</span>
              </div>
            )}
          </div>
          <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* AI Model Selector */}
      <div className="p-6 border-b border-border">
        <Button
          variant="outline"
          className="mx-auto flex items-center gap-2 border-custom-dark-blue text-custom-dark-blue hover:bg-custom-dark-blue hover:text-white"
        >
          <img src="/AI.png" alt="AI" className="w-4 h-4" />
          <span className="text-lg font-bold">AI Model</span>
          <ChevronDown className="w-4 h-4" />
        </Button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="">
              <div className="w-full mx-auto mb-6 ">
                <img
                  src='/bg.png'
                  alt="AI Brain"
                  className="w-64 h-64 object-contain"
                />
              </div>

            </div>
          </div>
        ) : (
          <div className="p-6">
            {messages.map((message, index) => (
              <div key={message.id}>
                {/* Add visual separation between user and assistant message pairs */}
                {index > 0 && (
                  <div className="border-t border-border my-6"></div>
                )}

                <div className="space-y-4">
                  {message.type === 'user' && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div className="flex-1">
                        {editingMessageId === message.id ? (
                          <div className="space-y-2">
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-full"
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleSaveEdit(message.id)}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setEditingMessageId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="group relative">
                            <p className="text-foreground">{message.content}</p>
                            {message.videoFile && (
                              <div className="mt-3 relative inline-block">
                                {message.thumbnailUrl ? (
                                  <img
                                    src={message.thumbnailUrl}
                                    alt={message.videoFile?.name || 'Video thumbnail'}
                                    className="w-64 h-36 object-cover rounded-lg border"
                                  />
                                ) : (
                                  <div className="w-64 h-36 bg-gray-200 rounded-lg border flex items-center justify-center">
                                    <Play className="w-6 h-6 text-gray-600" />
                                  </div>
                                )}
                              </div>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="absolute -right-2 -top-2 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => handleEdit(message.id, message.content)}
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {message.type === 'assistant' && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center">
                        <div className="w-4 h-4 bg-white rounded-sm"></div>
                      </div>
                      <div className="flex-1 space-y-3">
                        <p className="text-foreground">{message.content}</p>
                        {message.analysisResult?.status === 'done' && (
                          <div className="space-y-2">
                            <p className="text-sm text-success">Analysis complete. This person is accepted.</p>
                            <div className="flex gap-4">
                              {message.analysisResult.json_url && (
                                <button
                                  onClick={() => handleDownload(message.jobId, 'json')}
                                  className="text-primary hover:underline text-sm"
                                >
                                  Download JSON
                                </button>
                              )}
                              {message.analysisResult.pdf_url && (
                                <button
                                  onClick={() => handleDownload(message.jobId, 'pdf')}
                                  className="text-primary hover:underline text-sm"
                                >
                                  Download PDF
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                        {message.analysisResult?.status === 'processing' && (
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                              <p className="text-sm text-muted-foreground">Processing...</p>
                            </div>
                            {message.jobId && (
                              <Button size="sm" variant="outline" onClick={() => onCheckStatus?.(message.jobId, message.id)}>
                                Check status
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 border-t border-border">
        {/* File Preview */}
        {selectedFile && (
          <div className="mb-3 flex items-center justify-between bg-muted p-3 rounded-md">
            <div className="flex items-center gap-3">
              <div className="relative">
                {videoThumbnail ? (
                  <img
                    src={videoThumbnail}
                    alt="Video thumbnail"
                    className="w-16 h-16 object-cover rounded-md"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-200 rounded-md flex items-center justify-center">
                    <Play className="w-6 h-6 text-gray-600" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleRemoveFile}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Text messages disabled. Please attach a video."
              className="pr-12"
              onKeyDown={(e) => e.preventDefault()} // disable typing and Enter
              disabled
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={!selectedFile || isLoading}
            className="bg-gradient-primary hover:bg-primary-hover"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}