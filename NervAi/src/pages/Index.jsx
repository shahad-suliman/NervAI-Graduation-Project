import { useState, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ChatArea } from "@/components/ChatArea";
import { api, storage } from "@/services/api";
import { useToast } from "@/hooks/use-toast";


const Index = () => {
  const [messages, setMessages] = useState([]);
  const [activeJobId, setActiveJobId] = useState(null);
  const [recentChats, setRecentChats] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Load recent chats on mount
  useEffect(() => {
    const jobs = storage.getJobs();
    setRecentChats(jobs.map(job => ({ id: job.id, name: job.name })));
  }, []);

  // Load messages for active chat
  useEffect(() => {
    if (activeJobId) {
      const chatMessages = storage.getMessages(activeJobId);
      setMessages(chatMessages);
    } else {
      setMessages([]);
    }
  }, [activeJobId]);

  const handleNewChat = () => {
    setActiveJobId(null);
    setMessages([]);
  };

  const handleSelectChat = (chatId) => {
    setActiveJobId(chatId);
  };

  const generateMessageId = () => {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleSendMessage = async (content, file, thumbnailUrl) => {
    setIsLoading(true);

    // Create user message
    const userMessage = {
      id: generateMessageId(),
      type: 'user',
      content: content || (file ? file.name : ""),
      videoFile: file,
      thumbnailUrl: thumbnailUrl,
    };

    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);

    try {
      if (file) {
        // Upload video
        const uploadResponse = await api.uploadVideo(file);
        const jobId = uploadResponse.job_id;

        // Save job and update recent chats
        storage.saveJob(jobId, file.name);
        const jobs = storage.getJobs();
        setRecentChats(jobs.map(job => ({ id: job.id, name: job.name })));

        // Set as active chat
        setActiveJobId(jobId);

        // Save user message
        storage.saveMessage(jobId, userMessage);

        // Create assistant message with processing status
        const assistantMessage = {
          id: generateMessageId(),
          type: 'assistant',
          content: 'Video uploaded successfully. Status: processing... This may take a few minutes. You can check status below.',
          jobId: jobId,
          analysisResult: { status: 'processing' }
        };

        setMessages(prev => [...prev, assistantMessage]);
        storage.saveMessage(jobId, assistantMessage);

        // Show upload success toast
        toast({
          title: "Upload successful",
          description: "Your video is uploaded and processing. This may take a few minutes. Use 'Check status' to refresh.",
        });

      } else {
        // Handle text-only message
        if (activeJobId) {
          storage.saveMessage(activeJobId, userMessage);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to upload video. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMessage = (messageId, newContent) => {
    const updatedMessages = messages.map(msg =>
      msg.id === messageId ? { ...msg, content: newContent } : msg
    );
    setMessages(updatedMessages);

    if (activeJobId) {
      storage.updateMessage(activeJobId, messageId, { content: newContent });
    }
  };

  const handleCheckStatus = async (jobId, assistantMessageId) => {
    try {
      const result = await api.getResult(jobId);
      if (result.status === 'done') {
        // Update assistant message with results
        const updatedMessages = messages.map(msg =>
          msg.id === assistantMessageId ? { ...msg, analysisResult: result } : msg
        );
        setMessages(updatedMessages);
        storage.updateMessage(jobId, assistantMessageId, { analysisResult: result });
      } else {
        toast({
          title: 'Still processing',
          description: 'Please try again in a moment.',
        });
      }
    } catch (error) {
      console.error('Manual check failed:', error);
      toast({
        title: 'Error',
        description: 'Failed to check status. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Background polling every 60s for the latest processing assistant message
  useEffect(() => {
    let isChecking = false;
    const intervalId = setInterval(async () => {
      if (isChecking) return;
      const processingAssistant = [...messages]
        .reverse()
        .find(m => m.type === 'assistant' && m.analysisResult?.status === 'processing' && m.jobId);
      if (!processingAssistant) return;

      isChecking = true;
      try {
        await handleCheckStatus(processingAssistant.jobId, processingAssistant.id);
      } finally {
        isChecking = false;
      }
    }, 60000);

    return () => clearInterval(intervalId);
  }, [messages]);

  return (
    <div className="flex h-screen bg-background">
      <Sidebar
        recentChats={recentChats}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        activeChat={activeJobId || undefined}
      />
      <ChatArea
        messages={messages}
        onSendMessage={handleSendMessage}
        onEditMessage={handleEditMessage}
        onCheckStatus={handleCheckStatus}
        isLoading={isLoading}
      />
    </div>
  );
};

export default Index;