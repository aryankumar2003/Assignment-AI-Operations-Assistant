
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { fetchWithRetry } from "../utils/http";
import dotenv from "dotenv";

dotenv.config();

export const omdbTool = tool(
    async ({ title, year }: { title: string; year?: string }) => {
        const apiKey = process.env.OMDB_API_KEY;
        if (!apiKey) {
            return "Error: OMDB_API_KEY is not set in the environment variables.";
        }

        try {
            const params: any = {
                apikey: apiKey,
                t: title,
            };
            if (year) {
                params.y = year;
            }

            const response = await fetchWithRetry<any>("http://www.omdbapi.com/", { params });
            const data = response.data;

            if (data.Response === "False") {
                return `Error: ${data.Error}`;
            }

            return JSON.stringify({
                Title: data.Title,
                Year: data.Year,
                Rated: data.Rated,
                Released: data.Released,
                Runtime: data.Runtime,
                Genre: data.Genre,
                Director: data.Director,
                Writer: data.Writer,
                Actors: data.Actors,
                Plot: data.Plot,
                Language: data.Language,
                Country: data.Country,
                Awards: data.Awards,
                Ratings: data.Ratings,
                Metascore: data.Metascore,
                imdbRating: data.imdbRating,
                imdbVotes: data.imdbVotes,
                BoxOffice: data.BoxOffice,
                Production: data.Production,
                Website: data.Website,
            });
        } catch (error: any) {
            return `Error fetching movie info: ${error.message}`;
        }
    },
    {
        name: "get_movie_info",
        description: "Get detailed information about a movie using OMDb API. Use this tool when the user asks for movie details like plot, director, actors, or rating.",
        schema: z.object({
            title: z.string().describe("The title of the movie (e.g., 'Inception')"),
            year: z.string().nullable().optional().describe("The year of release (optional, e.g., '2010')"),
        }),
    }
);
