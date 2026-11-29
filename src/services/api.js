import { API_BASE_URL, setAuthToken, getAuthToken, getAuthHeaders } from '../config/env';

export { API_BASE_URL, setAuthToken, getAuthToken };

async function parseApiError(response, fallbackMessage) {
  let message = fallbackMessage;
  const text = await response.text().catch(() => '');
  if (text) {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data?.details) && data.details.length > 0 && data.details[0]?.message) {
        message = data.details[0].message;
      } else if (data?.error || data?.message) {
        message = data.error || data.message;
      }
    } catch (_) {
      message = text.substring(0, 160) || fallbackMessage;
    }
  }
  const err = new Error(message);
  err.status = response.status;
  return err;
}

// Public Platform Stats API
export const statsAPI = {
  getPublicStats: async () => {
    const response = await fetch(`${API_BASE_URL}/stats/public`);
    if (!response.ok) throw await parseApiError(response, 'Failed to fetch platform stats');
    return await response.json();
  }
};

// Notes API
export const notesAPI = {
  getVerifiedNotes: async (limit = 100) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes?limit=${limit}`);
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch notes');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.notes || []);
    } catch (error) {
      console.error('Error fetching notes:', error);
      return [];
    }
  },

  getAllNotes: async (limit = 100) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/all?limit=${limit}`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch all notes');
      const data = await response.json();
      return Array.isArray(data) ? data : (data.notes || []);
    } catch (error) {
      console.error('Error fetching all notes:', error);
      return [];
    }
  },

  getNoteById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch note');
      return await response.json();
    } catch (error) {
      console.error('Error fetching note:', error);
      throw error;
    }
  },

  getNotesBySubject: async (subject) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/subject/${encodeURIComponent(subject)}`);
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch notes by subject');
      return await response.json();
    } catch (error) {
      console.error('Error fetching notes by subject:', error);
      throw error;
    }
  },

  uploadNote: async (formData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/upload`, {
        method: 'POST',
        headers: getAuthHeaders(false),
        body: formData
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to upload note');
      return await response.json();
    } catch (error) {
      console.error('Error uploading note:', error);
      throw error;
    }
  },

  verifyNote: async (id, approved = true) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}/verify`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ verified: approved })
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to verify note');
      return await response.json();
    } catch (error) {
      console.error('Error verifying note:', error);
      throw error;
    }
  },

  downloadNote: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}/download`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to update download count');
      return await response.json();
    } catch (error) {
      console.error('Error updating download count:', error);
      throw error;
    }
  },

  likeNote: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}/like`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to like note');
      return await response.json();
    } catch (error) {
      console.error('Error liking note:', error);
      throw error;
    }
  },

  rateNote: async (id, rating) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}/rating`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ rating })
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to rate note');
      return await response.json();
    } catch (error) {
      console.error('Error rating note:', error);
      throw error;
    }
  },

  deleteNote: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to delete note');
      return await response.json();
    } catch (error) {
      console.error('Error deleting note:', error);
      throw error;
    }
  }
};

// Users API
export const usersAPI = {
  getUserById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(id)}`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch user');
      return await response.json();
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  },

  getUserByEmail: async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/email/${encodeURIComponent(email)}`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch user');
      return await response.json();
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  },

  createUser: async (userData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to create user');
      const data = await response.json();
      if (data.token) setAuthToken(data.token);
      return data;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  getAllUsers: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch users');
      return await response.json();
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  updateUser: async (id, userData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(userData)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to update user profile');
      return await response.json();
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  },

  updateUserPoints: async (id, points) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(id)}/points`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ points })
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to update user points');
      return await response.json();
    } catch (error) {
      console.error('Error updating user points:', error);
      throw error;
    }
  },

  login: async (credentials) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      if (!response.ok) throw await parseApiError(response, 'Login failed');
      const data = await response.json();
      if (data.token) setAuthToken(data.token);
      return data;
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  },

  googleLogin: async (token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      if (!response.ok) throw await parseApiError(response, 'Google login failed');
      const data = await response.json();
      if (data.token) setAuthToken(data.token);
      return data;
    } catch (error) {
      console.error('Error during Google login:', error);
      throw error;
    }
  },

  sendHeartbeat: async (userId, sessionToken) => {
    try {
      await fetch(`${API_BASE_URL}/users/heartbeat`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ userId, sessionToken }),
        keepalive: true
      });
    } catch (error) {
      // Silent fail for heartbeat
    }
  },

  setOffline: async (userId) => {
    try {
      await fetch(`${API_BASE_URL}/users/${encodeURIComponent(userId)}/offline`, {
        method: 'POST',
        headers: getAuthHeaders(),
        keepalive: true
      });
    } catch (error) {
      console.error('Failed to set offline status', error);
    }
  },

  logout: async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: getAuthHeaders(),
        keepalive: true
      });
    } catch (error) {
      console.error('Failed to log out cleanly:', error);
    } finally {
      setAuthToken(null);
    }
  }
};

// Leaderboard API
export const leaderboardAPI = {
  getLeaderboard: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/leaderboard`);
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch leaderboard');
      return await response.json();
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      throw error;
    }
  },

  getUserRank: async (userId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/leaderboard/user/${encodeURIComponent(userId)}`);
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch user rank');
      return await response.json();
    } catch (error) {
      console.error('Error fetching user rank:', error);
      throw error;
    }
  },

  updateLeaderboard: async (userId, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/leaderboard/update/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to update leaderboard');
      return await response.json();
    } catch (error) {
      console.error('Error updating leaderboard:', error);
      throw error;
    }
  }
};

// Messages API
export const messagesAPI = {
  getGroupMessages: async (groupName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/group/${encodeURIComponent(groupName)}`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch messages');
      return await response.json();
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  },

  sendMessage: async (messageData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/send`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(messageData)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to send message');
      return await response.json();
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  getGroups: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/groups`, {
        headers: getAuthHeaders(false)
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to fetch groups');
      return await response.json();
    } catch (error) {
      console.error('Error fetching groups:', error);
      throw error;
    }
  }
};

// Career API
export const careerAPI = {
  chat: async (message, options = {}) => {
    try {
      const response = await fetch(`${API_BASE_URL}/career/chat`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ message, ...options })
      });
      if (!response.ok) throw await parseApiError(response, 'Failed to get career advice');
      return await response.json();
    } catch (error) {
      console.error('Error fetching career advice:', error);
      throw error;
    }
  }
};
