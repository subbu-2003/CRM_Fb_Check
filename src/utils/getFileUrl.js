import { BASE_URL } from "../Axios";

const getFileUrl = (path = "") => {
    if (!path) return "";
    // Already a full URL (blob storage, CDN, etc.)
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    // Relative path — prepend API base without /api suffix
    const staticBase = BASE_URL.replace(/\/api\/?$/, "");
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${staticBase}${cleanPath}`;
};

export default getFileUrl;