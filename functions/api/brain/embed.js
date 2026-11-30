// POST /api/brain/embed: turns a visitor's search in the second brain into a vector.
//
// The brain's notes are embedded once at build time (scripts/build-brain.mjs) with the same model,
// so the browser can compare this query vector with every note and light up the closest ones by
// meaning, not by matching words. Gemini embeddings (free tier) on the Google key; the key stays here.

import { checkRate, corsHeaders } from "../../../axon/guard.js";

const BRAIN_MODEL = "gemini-embedding-001";
const BRAIN_DIMS = 256;

export function onRequestOptions({ request, env }) {
    return new Response(null, { status: 204, headers: corsHeaders(request, env) });
}

export async function onRequestPost({ request, env }) {
    const headers = corsHeaders(request, env);
    const key = env.GOOGLE_API_KEY || env.GEMINI_API_KEY;
    if (!key) return Response.json({ detail: "Search by meaning isn't set up." }, { status: 503, headers });

    let text = "";
    try {
        text = String((await request.json()).text || "").trim().slice(0, 300);
    } catch {
        return Response.json({ detail: "Send JSON: {text}" }, { status: 400, headers });
    }
    if (!text) return Response.json({ detail: "Type something to search." }, { status: 400, headers });

    const ip = request.headers.get("CF-Connecting-IP") || "local";
    if (await checkRate(env, `brain:${ip}`, { perMinute: 20, perDay: 300 })) {
        return Response.json({ detail: "rate" }, { status: 429, headers });
    }

    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${BRAIN_MODEL}:embedContent`, {
            method: "POST",
            headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
            body: JSON.stringify({ content: { parts: [{ text }] }, outputDimensionality: BRAIN_DIMS, taskType: "RETRIEVAL_QUERY" }),
        });
        const data = await res.json().catch(() => ({}));
        const v = data?.embedding?.values;
        if (!res.ok || !Array.isArray(v)) throw new Error(`${res.status}`);
        return Response.json({ v: v.map((x) => Math.round(x * 10000) / 10000) }, { headers });
    } catch (err) {
        console.error("brain embed failed:", err?.message || err);
        return Response.json({ detail: "unavailable" }, { status: 502, headers });
    }
}
