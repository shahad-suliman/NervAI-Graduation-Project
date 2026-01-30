const API_BASE_URL = 'https://1d91addef796.ngrok-free.app';


export const api = {
  async uploadVideo(file) {S
    const formData = new FormData();
    formData.append('file', file);

    console.log('Starting upload for file:', file.name, 'Size:', file.size);

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      body: formData,
      headers: {
        'ngrok-skip-browser-warning': 'true', // Skip ngrok browser warning
      },
    });

    console.log('Upload response status:', response.status);
    console.log('Upload response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Upload failed:', response.status, errorText);
      throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    console.log('Upload successful:', result);
    return result;
  },

  async getResult(jobId) {
    const response = await fetch(`${API_BASE_URL}/result/${jobId}`, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Get result failed:', response.status, errorText);
      throw new Error(`Failed to get result: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  },

  async downloadFile(jobId, type) {
    const response = await fetch(`${API_BASE_URL}/download/${jobId}?type=${type}`, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Download failed:', response.status, errorText);
      throw new Error(`Failed to download file: ${response.status} ${response.statusText} - ${errorText}`);
    }

    // Get filename from response headers or use default
    const contentDisposition = response.headers.get('content-disposition');
    let filename = `${jobId}.${type}`;

    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }

    // Create blob and download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },
};

// Local storage utilities
export const storage = {
  saveJob(jobId, filename) {
    const jobs = this.getJobs();
    jobs.push({ id: jobId, name: filename, timestamp: Date.now() });
    localStorage.setItem('nervai_jobs', JSON.stringify(jobs));
  },

  getJobs() {
    const jobs = localStorage.getItem('nervai_jobs');
    return jobs ? JSON.parse(jobs) : [];
  },

  saveMessage(jobId, message) {
    const messages = this.getMessages(jobId);
    messages.push(message);
    localStorage.setItem(`nervai_messages_${jobId}`, JSON.stringify(messages));
  },

  getMessages(jobId) {
    const messages = localStorage.getItem(`nervai_messages_${jobId}`);
    return messages ? JSON.parse(messages) : [];
  },

  updateMessage(jobId, messageId, updates) {
    const messages = this.getMessages(jobId);
    const messageIndex = messages.findIndex(m => m.id === messageId);
    if (messageIndex !== -1) {
      messages[messageIndex] = { ...messages[messageIndex], ...updates };
      localStorage.setItem(`nervai_messages_${jobId}`, JSON.stringify(messages));
    }
  },

  clearChat(jobId) {
    localStorage.removeItem(`nervai_messages_${jobId}`);
  }
};