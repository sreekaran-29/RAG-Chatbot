import { Api, endPoints } from "../Constant/Apis"
const baseURI = endPoints.baseUrl;

export const generate = async (params, onStreamChunk) => {
    try {
        const urlParams = new URLSearchParams(params).toString();

        const res = await fetch(
            baseURI + endPoints.generate + '?' + urlParams,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            }
        );

        if (res.headers.get('content-type')?.includes('text/plain')) {
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let result = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                result += chunk;

                if (onStreamChunk) {
                    onStreamChunk(chunk, result);
                }
            }

            return { is_success: true, data: { response: result } };
        } else {
            return await res.json();
        }
    } catch (error) {
        console.error('Error in generate:', error);
        throw error;
    }
};


export const getQuestions = async () => {
    try {
        const res = await fetch(endPoints.baseUrl + endPoints.preDefinedQuestions, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });
        const response = await res.json();
        return response;
    } catch (error) {
        console.error('Error in getQuestions:', error);
        throw error;
    }
};

export const getAllFiles = async () => {
    try {
        const res = await fetch(endPoints.baseUrl + endPoints.getAllFiles, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });
        const response = await res.json();
        return response;
    } catch (error) {
        console.error('Error in getAllFiles:', error);
        throw error;
    }
};

export const deleteFile = async (uniqueId) => {
    try {
        const res = await fetch(endPoints.baseUrl + endPoints.deleteFile+"?unique_id="+uniqueId, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
        });
        const response = await res.json();
        return response;
    } catch (error) {
        console.error('Error in deleteFile:', error);
        throw error;
    }
};

export const uploadDocument = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch(endPoints.baseUrl + endPoints.uploadDocument, {
            method: 'POST',
            body: formData
        });
        const response = await res.json();
        return response;
    } catch (error) {
        console.error('Error in uploadFile:', error);
        throw error;
    }
};