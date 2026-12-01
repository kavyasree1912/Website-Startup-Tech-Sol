import {
  CompanyInfo,
  Service,
  Project,
  BlogPost,
  Job,
  JobApplication,
  Enquiry,
  User,
  DashboardStats,
  Review
} from '../types.js';
import {
  STATIC_BLOG_POSTS,
  STATIC_COMPANY_INFO,
  STATIC_GOOGLE_REVIEW_URL,
  STATIC_JOBS,
  STATIC_PROJECTS,
  STATIC_REVIEWS,
  STATIC_SERVICES
} from '../data/staticCatalog.js';

const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const apiUrl = (path: string) => `${API_BASE}${path}`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('sts_admin_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

async function fetchJsonStrict<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), init);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Unexpected non-JSON response (${res.status})`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Public
  async getCompanyInfo(): Promise<CompanyInfo> {
    try {
      return await fetchJsonStrict<CompanyInfo>('/api/company/info');
    } catch {
      return STATIC_COMPANY_INFO;
    }
  },

  async getServices(): Promise<Service[]> {
    try {
      return await fetchJsonStrict<Service[]>('/api/services');
    } catch {
      return STATIC_SERVICES;
    }
  },

  async getServiceBySlug(slug: string): Promise<Service> {
    try {
      return await fetchJsonStrict<Service>(`/api/services/${slug}`);
    } catch (err) {
      const match = STATIC_SERVICES.find((s) => s.slug === slug);
      if (match) return match;
      throw err;
    }
  },

  async getProjects(params?: { category?: string; search?: string }): Promise<Project[]> {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.search) query.append('search', params.search);
    try {
      return await fetchJsonStrict<Project[]>(`/api/projects?${query.toString()}`);
    } catch {
      return STATIC_PROJECTS.filter((project) => {
        const catOk = !params?.category || params.category === 'All' || project.category === params.category;
        const searchTerm = params?.search?.trim().toLowerCase();
        const searchOk =
          !searchTerm ||
          project.title.toLowerCase().includes(searchTerm) ||
          project.summary.toLowerCase().includes(searchTerm) ||
          project.category.toLowerCase().includes(searchTerm);
        return catOk && searchOk;
      });
    }
  },

  async getProjectBySlug(slug: string): Promise<Project> {
    try {
      return await fetchJsonStrict<Project>(`/api/projects/${slug}`);
    } catch (err) {
      const match = STATIC_PROJECTS.find((p) => p.slug === slug);
      if (match) return match;
      throw err;
    }
  },

  async getBlogPosts(params?: { category?: string; search?: string }): Promise<BlogPost[]> {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.search) query.append('search', params.search);
    try {
      return await fetchJsonStrict<BlogPost[]>(`/api/blog?${query.toString()}`);
    } catch {
      return STATIC_BLOG_POSTS.filter((post) => {
        const catOk = !params?.category || params.category === 'All' || post.category === params.category;
        const searchTerm = params?.search?.trim().toLowerCase();
        const searchOk =
          !searchTerm ||
          post.title.toLowerCase().includes(searchTerm) ||
          post.excerpt.toLowerCase().includes(searchTerm);
        return catOk && searchOk;
      });
    }
  },

  async getBlogPostBySlug(slug: string): Promise<BlogPost> {
    try {
      return await fetchJsonStrict<BlogPost>(`/api/blog/${slug}`);
    } catch (err) {
      const match = STATIC_BLOG_POSTS.find((b) => b.slug === slug);
      if (match) return match;
      throw err;
    }
  },

  async getCareers(): Promise<Job[]> {
    try {
      return await fetchJsonStrict<Job[]>('/api/careers');
    } catch {
      return STATIC_JOBS;
    }
  },

  async getCareerBySlug(slug: string): Promise<Job> {
    try {
      return await fetchJsonStrict<Job>(`/api/careers/${slug}`);
    } catch (err) {
      const match = STATIC_JOBS.find((j) => j.slug === slug);
      if (match) return match;
      throw err;
    }
  },

  async applyForJob(slug: string, application: {
    name: string;
    email: string;
    phone: string;
    linkedin?: string;
    portfolio?: string;
    resume_note?: string;
    resume_file_name?: string;
    resume_file_data?: string;
    resume_file_size?: string;
  }): Promise<{ success: boolean; message: string; company_email?: string }> {
    return fetchJsonStrict<{ success: boolean; message: string; company_email?: string }>(
      `/api/careers/${slug}/apply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(application)
      }
    );
  },

  async submitEnquiry(enquiry: {
    type?: 'contact' | 'service' | 'project';
    name: string;
    email: string;
    phone?: string;
    service?: string;
    budget?: string;
    timeline?: string;
    message: string;
    honeypot?: string;
  }): Promise<{ success: boolean; message: string }> {
    return fetchJsonStrict<{ success: boolean; message: string }>('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enquiry)
    });
  },

  async subscribeNewsletter(email: string): Promise<{ success: boolean; message: string }> {
    return fetchJsonStrict<{ success: boolean; message: string }>('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
  },

  async getReviews(): Promise<Review[]> {
    try {
      return await fetchJsonStrict<Review[]>('/api/reviews');
    } catch {
      return STATIC_REVIEWS;
    }
  },

  async submitReview(review: {
    name: string;
    role?: string;
    content: string;
    rating?: number;
  }): Promise<{ success: boolean; message: string; review: Review }> {
    return fetchJsonStrict<{ success: boolean; message: string; review: Review }>('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(review)
    });
  },

  async getReviewUrl(): Promise<{ url: string }> {
    try {
      return await fetchJsonStrict<{ url: string }>('/api/settings/review-url');
    } catch {
      return { url: STATIC_GOOGLE_REVIEW_URL };
    }
  },

  async updateReviewUrl(url: string): Promise<{ success: boolean; message: string; url: string }> {
    const headers = getAuthHeaders();
    const endpoint = headers.Authorization ? '/api/admin/settings/review-url' : '/api/settings/review-url';
    return fetchJsonStrict<{ success: boolean; message: string; url: string }>(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ url })
    });
  },

  async getAdminReviews(): Promise<any[]> {
    return fetchJsonStrict<any[]>('/api/admin/reviews', {
      headers: getAuthHeaders()
    });
  },

  async deleteAdminReview(id: number): Promise<{ success: boolean; message: string }> {
    return fetchJsonStrict<{ success: boolean; message: string }>(`/api/admin/reviews/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async toggleAdminReview(id: number): Promise<{ success: boolean; is_approved: number }> {
    return fetchJsonStrict<{ success: boolean; is_approved: number }>(`/api/admin/reviews/${id}/toggle`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
  },

  // Auth
  async login(credentials: { email: string; password: string }): Promise<{ token: string; user: User }> {
    return fetchJsonStrict<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
  },

  async getMe(): Promise<{ user: User }> {
    return fetchJsonStrict<{ user: User }>('/api/admin/me', {
      headers: getAuthHeaders()
    });
  },

  // Protected Admin
  async getDashboardStats(): Promise<DashboardStats> {
    return fetchJsonStrict<DashboardStats>('/api/admin/stats', { headers: getAuthHeaders() });
  },

  async getAdminEnquiries(): Promise<Enquiry[]> {
    return fetchJsonStrict<Enquiry[]>('/api/admin/enquiries', { headers: getAuthHeaders() });
  },

  async updateEnquiryStatus(id: number, status: string, notes?: string): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/enquiries/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, notes })
    });
  },

  async deleteEnquiry(id: number): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/enquiries/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async saveService(serviceData: Partial<Service>, id?: number): Promise<{ success: boolean; id?: number }> {
    const url = id ? `/api/admin/services/${id}` : '/api/admin/services';
    const method = id ? 'PUT' : 'POST';
    return fetchJsonStrict<{ success: boolean; id?: number }>(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(serviceData)
    });
  },

  async deleteService(id: number): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/services/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async saveProject(projectData: Partial<Project>, id?: number): Promise<{ success: boolean; id?: number }> {
    const url = id ? `/api/admin/projects/${id}` : '/api/admin/projects';
    const method = id ? 'PUT' : 'POST';
    return fetchJsonStrict<{ success: boolean; id?: number }>(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(projectData)
    });
  },

  async deleteProject(id: number): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async saveBlogPost(blogData: Partial<BlogPost>, id?: number): Promise<{ success: boolean; id?: number }> {
    const url = id ? `/api/admin/blog/${id}` : '/api/admin/blog';
    const method = id ? 'PUT' : 'POST';
    return fetchJsonStrict<{ success: boolean; id?: number }>(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(blogData)
    });
  },

  async deleteBlogPost(id: number): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/blog/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async getAdminApplications(): Promise<JobApplication[]> {
    return fetchJsonStrict<JobApplication[]>('/api/admin/applications', { headers: getAuthHeaders() });
  },

  async updateApplicationStatus(id: number, status: string): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/applications/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
  },

  async getAdminNewsletter(): Promise<Array<{ id: number; email: string; subscribed_at: string }>> {
    return fetchJsonStrict<Array<{ id: number; email: string; subscribed_at: string }>>('/api/admin/newsletter', {
      headers: getAuthHeaders()
    });
  },

  async deleteNewsletterSubscriber(id: number): Promise<{ success: boolean }> {
    return fetchJsonStrict<{ success: boolean }>(`/api/admin/newsletter/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    return fetchJsonStrict<{ success: boolean; message: string }>('/api/admin/change-password', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
  }
};
