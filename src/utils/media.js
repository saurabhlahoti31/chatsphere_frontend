export const getMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  
  // Extract backend origin from API URL (e.g. 'http://localhost:5000/api' -> 'http://localhost:5000')
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const base = apiUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '');
  return `${base}/${url.replace(/^\/+/, '')}`;
};
