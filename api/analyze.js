
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is not configured."
      });
    }

    const { resume, jobDesc, systemPrompt } = req.body || {};

    if (!resume || !jobDesc || !systemPrompt) {
      return res.status(400).json({
        error: "Resume, job description and system prompt are required."
      });
    }

    const prompt = `
${systemPrompt}

RESUME:
${resume}

JOB DESCRIPTION:
${jobDesc}

Return only a valid JSON object with the required fields.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiResponse) {
      return res.status(500).json({
        error: "Gemini returned an empty response."
      });
    }

    let analysis;

    try {
      analysis = JSON.parse(aiResponse);
    } catch (error) {
      return res.status(500).json({
        error: "Gemini returned invalid JSON."
      });
    }

    return res.status(200).json({
      analysis: analysis
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "Something went wrong."
    });
  }
};


