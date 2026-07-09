"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function UsageLogs() {
    const [logs, setLogs] = useState<any[]>([]); // FIXED TS ERROR

    useEffect(() => {
        fetchLogs();
    }, []);

    async function fetchLogs() {
        const { data, error } = await supabase.from("usage_logs").select("*");
        if (!error && data) {
            const sortedData = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            setLogs(sortedData);
        }
    }

    return (
        <div style={{ padding: "2rem", fontFamily: "system-ui, sans-serif", maxWidth: "600px" }}>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h1 style={{ margin: 0 }}>System Logs</h1>
                {/* BUTTON TO PAGE 1 (MAIN DATABASE) */}
                <Link href="/" style={{ padding: "8px 16px", background: "#333", color: "white", textDecoration: "none", borderRadius: "5px", fontWeight: "bold" }}>
                    ← Back to Database
                </Link>
            </div>

            <ul style={{ listStyle: "none", padding: 0 }}>
                {logs.map((log) => (
                    <li key={log.id} style={{ padding: "12px", background: "#222", marginBottom: "8px", borderRadius: "5px", color: "white", borderLeft: "4px solid #0070f3" }}>
                        <div style={{ fontSize: "0.8rem", color: "#888", marginBottom: "6px" }}>
                            {new Date(log.created_at).toLocaleString()}
                        </div>
                        <div>
                            <strong style={{ color: "#0070f3" }}>[{log.action}]</strong> {log.details}
                        </div>
                    </li>
                ))}
            </ul>

            {logs.length === 0 && (
                <p style={{ color: "#888", textAlign: "center" }}>No logs recorded yet.</p>
            )}
        </div>
    );
}