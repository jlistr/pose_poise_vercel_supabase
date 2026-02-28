const REPLICATE_API_TOKEN = Deno.env.get('REPLICATE_API_TOKEN');

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json();

    if (body.predictionId) {
       // Poll existing prediction
       const response = await fetch(`https://api.replicate.com/v1/predictions/${body.predictionId}`, {
           method: "GET",
           headers: {
               "Authorization": `Token ${REPLICATE_API_TOKEN}`,
               "Content-Type": "application/json",
           }
       });
       const prediction = await response.json();
       return new Response(JSON.stringify(prediction), { 
           headers: { ...corsHeaders, "Content-Type": "application/json" },
           status: response.status
       });
    }

    const { imageUrl } = body;

    if (!imageUrl) {
        return new Response(JSON.stringify({ error: "Missing imageUrl or predictionId" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 400
        });
    }

    // 1. Trigger the Upscale (using Real-ESRGAN x4)
    const response = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        "Authorization": `Token ${REPLICATE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Model: nightmareai/real-esrgan
        version: "42fed1c0cf092c05344754739629ac6e480bc3035aa5836a086202e4822002f1",
        input: {
          image: imageUrl,
          scale: 4, // Upscale factor
          face_enhance: true // Useful for cards with people
        }
      }),
    });

    const prediction = await response.json();

    if (!response.ok) {
        return new Response(JSON.stringify({ error: prediction }), { 
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: response.status
        });
    }

    // 2. Return the prediction ID/Status
    // Note: Replicate is asynchronous; you may need to poll for the result
    return new Response(JSON.stringify(prediction), { 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { 
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500 
    });
  }
})
