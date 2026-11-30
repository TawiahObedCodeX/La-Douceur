import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const schema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

/**
 * Optional reverse geocoding. The private API key is used only on the server and the
 * browser never receives it. When no provider is configured, the client keeps the
 * coordinates and asks the customer to confirm the address manually.
 */
export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "geocode"), 20, 60_000);
    const { latitude, longitude } = schema.parse(await parseJson(request));
    const apiKey = process.env.MAPS_API_KEY;
    if (!apiKey) {
      throw new ApiError("Reverse geocoding is not configured.", 503, "GEOCODING_UNAVAILABLE");
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" },
    );
    if (!response.ok) {
      throw new ApiError("Location lookup failed. Please enter your address manually.", 502, "GEOCODING_FAILED");
    }
    const payload = (await response.json()) as {
      status?: string;
      results?: Array<{ formatted_address?: string }>;
    };
    if (payload.status !== "OK" || !payload.results?.[0]?.formatted_address) {
      throw new ApiError("No address was found for these coordinates.", 404, "NO_ADDRESS");
    }
    return ok({ formattedAddress: payload.results[0].formatted_address });
  } catch (error) {
    return fail(error);
  }
}
