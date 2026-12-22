import api from "./api";

//Create a website test
export const createTest = async (websiteUrl) => {
    const response = await api.post("/api/tests" , {
        websiteUrl
    });

    return response.data;
};

//Get all test runs
export const getAllTests = async () => {
    const response = await api.get("/api/tests");

    return response.data;
};

//Get one test run
export const getTestById = async (id) => {
    const response = await api.get(`/api/tests/${id}`);

    return response.data;
};

//Get Screenshot URL
export const getScreenshotUrl = (id , index) => {
    return `${api.defaults.baseURL}/api/tests/${id}/screenshots/${index}`;
};