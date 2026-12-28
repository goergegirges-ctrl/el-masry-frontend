import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:4000";

const options = { baseURL, withCredentials: true };
const axiosClient = axios.create(options);

// This exchange must never send or refresh an existing application JWT.
const oauthClient = axios.create(options);
export function exchangeOAuthToken(accessToken) {
    return oauthClient.post('/api/users/oauth-login', null, {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 15000,
    });
}

axiosClient.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

let pending;
export async function signOutCustomer() {
    await axios.post(baseURL+'/api/users/logout', {}, {...options,timeout:10000});
    sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
    localStorage.removeItem('wishlist');
}
axiosClient.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status===401 && originalRequest && !originalRequest._retry && originalRequest.headers.Authorization && !/\/(login|register)$/.test(originalRequest.url)) {
            originalRequest._retry=true;
            const prior=sessionStorage.getItem('token');
            try {
                pending ??= axios.post(baseURL+'/api/users/refresh', {}, {...options,timeout:10000}).finally(()=>{pending=null});
                const {data}=await pending;
                if(!data.success || !data.token || !['user','customer'].includes(data.role)) throw Error('Expired');
                if(sessionStorage.getItem('token')===prior) sessionStorage.setItem('token',data.token);
                if(sessionStorage.getItem('token')===data.token) return axiosClient(originalRequest);
            } catch {
                if(sessionStorage.getItem('token')===prior) {
                    sessionStorage.removeItem('token');
                    sessionStorage.removeItem('user');
                    window.location.assign('/login');
                }
            }
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
