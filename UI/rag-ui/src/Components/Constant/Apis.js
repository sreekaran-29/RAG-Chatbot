import { getAllFiles } from "../Services/ApiCalls";

export const endPoints ={
    baseUrl: "http://127.0.0.1:8000/api/",
    generate: 'prompt/generateResponse',
    uploadDocument: 'documents/upload',
    preDefinedQuestions: 'prompt/predefinedQuestions',
    getAllFiles: 'documents/getAllFiles',
    deleteFile: 'documents/deleteFile',
}