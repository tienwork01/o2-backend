import { CategoryType, PrismaClient } from "@prisma/client";
import axios from 'axios';

const prisma = new PrismaClient();

const TRUEWAY_GEOCODING_ENDPOINT = process.env.TRUEWAY_GEOCODING_ENDPOINT;
const TRUEWAY_GEOCODING_HOST = process.env.TRUEWAY_GEOCODING_HOST;
const TRUEWAY_GEOCODING_API_KEY = process.env.TRUEWAY_GEOCODING_API_KEY;
const PLATFORM_ID = 1;

async function main() {
    const listBranch = await prisma.cateServiceCategory.findMany({
        where: {
            platformId: PLATFORM_ID,
            categoryType: CategoryType.branch,
        }
    })

    async function geocodeAddress(address: string): Promise<{ latitude: number, longitude: number } | null> {
        if (!TRUEWAY_GEOCODING_ENDPOINT || !TRUEWAY_GEOCODING_HOST || !TRUEWAY_GEOCODING_API_KEY) {
            console.error("Geocoding endpoint, host or API key is not defined.");
            return null;
        }
        try {
            const response = await axios.get(TRUEWAY_GEOCODING_ENDPOINT, {
                params: {
                    address,
                    language: 'en',
                },
                headers: {
                    'x-rapidapi-host': TRUEWAY_GEOCODING_HOST,
                    'x-rapidapi-key': TRUEWAY_GEOCODING_API_KEY,
                },
            });

            if (response?.data?.results?.length > 0) {
                return {
                    latitude: response.data.results[0]?.location?.lat,
                    longitude: response.data.results[0]?.location?.lng,
                };
            }
            return null;
        } catch (error) {
            console.error(`Error geocoding address "${address}":`, error.response?.data || error.message);
            return null;
        }
    }

    for (const branch of listBranch) {
        const address = branch.address;
        if (!address) continue;

        console.log(`Geocoding address: ${address}`);
        const location = await geocodeAddress(address);

        if (location) {
            console.log(`Found coordinates for "${address}": ${location.latitude}, ${location.longitude}`);
            await prisma.cateServiceCategory.update({
                where: { id: branch.id },
                data: {
                    metadata: {
                        ...(branch.metadata as object || {}),
                        latitude: location.latitude,
                        longitude: location.longitude
                    }
                }
            });
        } else {
            console.log(`Could not find coordinates for "${address}"`);
        }
    }

    console.log(`Seeding ${listBranch.length} branches with geocoding completed.`);
}

main()
    .catch((e) => {
        throw e;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });