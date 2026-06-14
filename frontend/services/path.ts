// services/path.ts
export const BASE_URL = "http://127.0.0.1:8000";

export const getSuffixByFolder = async (path: string): Promise<string[]> => {
    // Dùng URLSearchParams để encode đường dẫn chứa dấu gạch chéo
    const response = await fetch(`${BASE_URL}/suffix_list?path=${encodeURIComponent(path)}`);

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Có lỗi xảy ra khi gọi API");
    }

    const data = await response.json();
    return data.extensions; // Đảm bảo backend trả về { "extensions": [...] }
};

