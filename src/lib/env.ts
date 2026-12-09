const apiUrl = process.env.EXPO_PUBLIC_API_URL;

export const env = {
  // No trailing slash. Set in .env.local (see .env.example); never put secrets in EXPO_PUBLIC_ values.
  apiUrl: (apiUrl ?? 'http://10.0.2.2:8000/api/v1').replace(/\/+$/, ''),
};
