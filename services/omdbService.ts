import { OMDB_API_KEY } from '../constants';
import { OMDBData, OMDBResponse } from '../types';

export const fetchOMDBData = async (imdbId: string): Promise<OMDBResponse> => {
    if (!imdbId) return { data: null, error: 'No IMDb ID provided' };
    try {
        const url = `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}&i=${imdbId}`;
        const response = await fetch(url);
        if (!response.ok) return { data: null, error: `HTTP Error: ${response.status}` };
        const data = await response.json();
        if (data.Response === 'False') {
            return { data: null, error: data.Error };
        }
        return { data, error: null };
    } catch (error: any) {
        return { data: null, error: error.message || 'Network Error' };
    }
};

export const fetchOMDBDataByTitle = async (title: string, year?: string): Promise<OMDBResponse> => {
    if (!title) return { data: null, error: 'No title provided' };
    try {
        const yParam = year ? `&y=${year}` : '';
        const url = `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}&t=${encodeURIComponent(title)}${yParam}`;
        const response = await fetch(url);
        if (!response.ok) return { data: null, error: `HTTP Error: ${response.status}` };
        const data = await response.json();
        if (data.Response === 'False') {
            return { data: null, error: data.Error };
        }
        return { data, error: null };
    } catch (error: any) {
        return { data: null, error: error.message || 'Network Error' };
    }
};