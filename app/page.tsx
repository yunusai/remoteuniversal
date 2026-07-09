"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function NeuraGlassDashboard() {
  const [signals, setSignals] = useState<any[]>([]); // FIXED TS ERROR
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    fetchSignals();
  }, []);

  async function fetchSignals() {
    const { data, error } = await supabase.from("ir_signals").select("*");
    if (!error && data) {
      const sortedData = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setSignals(sortedData);
    }
  }

  async function renameSignal(id: any) {
    if (!editName.trim()) return;
    const { error } = await supabase.from("ir_signals").update({ name: editName }).eq("id", id);
    if (!error) {
      setEditingId(null);
      fetchSignals();
    }
  }

  async function deleteSignal(id: any) {
    await supabase.from("ir_signals").delete().eq("id", id);
    fetchSignals();
  }

  const filteredSignals = signals.filter((sig) => {
    const signalName = sig.name || "";
    return signalName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div style={{ padding: "2rem", fontFamily: "system-ui, sans-serif", maxWidth: "600px" }}>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1 style={{ margin: 0 }}>NeuraGlass IR Database</h1>
        {/* BUTTON TO PAGE 2 (LOGS) */}
        <Link href="/logs" style={{ padding: "8px 16px", background: "#0070f3", color: "white", textDecoration: "none", borderRadius: "5px", fontWeight: "bold" }}>
          View Logs →
        </Link>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="🔍 Search signals by name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ padding: "10px", width: "100%", color: "black", borderRadius: "5px", border: "1px solid #ccc", boxSizing: "border-box" }}
        />
      </div>

      <h3>Saved Signals (Newest First)</h3>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {filteredSignals.map((sig) => (
          <li key={sig.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px", background: "#333", marginBottom: "5px", borderRadius: "5px", color: "white" }}>
            {editingId === sig.id ? (
              <div style={{ display: "flex", gap: "10px", flex: 1, marginRight: "10px" }}>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ padding: "5px", flex: 1, color: "black", borderRadius: "3px", border: "none" }} />
                <button onClick={() => renameSignal(sig.id)} style={{ background: "green", color: "white", border: "none", cursor: "pointer", padding: "5px 10px", borderRadius: "3px" }}>Save</button>
                <button onClick={() => setEditingId(null)} style={{ background: "gray", color: "white", border: "none", cursor: "pointer", padding: "5px 10px", borderRadius: "3px" }}>Cancel</button>
              </div>
            ) : (
              <>
                <span style={{ marginRight: "10px", wordBreak: "break-all" }}>
                  <strong>{sig.name || "Unnamed Signal"}</strong>: {sig.raw_data ? `${sig.raw_data.substring(0, 20)}...` : "No data"}
                </span>
                <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                  <button onClick={() => { setEditingId(sig.id); setEditName(sig.name || ""); }} style={{ background: "#0070f3", color: "white", border: "none", cursor: "pointer", padding: "5px 10px", borderRadius: "3px" }}>Rename</button>
                  <button onClick={() => deleteSignal(sig.id)} style={{ background: "red", color: "white", border: "none", cursor: "pointer", padding: "5px 10px", borderRadius: "3px" }}>Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {filteredSignals.length === 0 && (
        <p style={{ color: "#888", textAlign: "center" }}>No matching signals found.</p>
      )}
    </div>
  );
}