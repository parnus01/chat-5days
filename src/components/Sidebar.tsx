import React from "react";
import { useChatStore } from "../store/chatStore";
import type { UserId, ChannelId } from "../types";

const users: UserId[] = ["Sam", "Russell", "Joyse"];
const channels: { id: ChannelId; name: string }[] = [
    { id: "1", name: "General Channel" },
    { id: "2", name: "Technology Channel" },
    { id: "3", name: "LGTM Channel" },
];

export const Sidebar: React.FC = () => {
    const currentUser = useChatStore((s) => s.currentUser);
    const setCurrentUser = useChatStore((s) => s.setCurrentUser);
    const currentChannel = useChatStore((s) => s.currentChannel);
    const setCurrentChannel = useChatStore((s) => s.setCurrentChannel);

    return (
        <aside className="w-72 border-r border-black/10 dark:border-white/10 p-4 space-y-6">
            <div>
                <h3 className="font-semibold mb-2">1. Choose your user</h3>
                <select
                    className="w-full rounded-xl border bg-white dark:bg-neutral-900 px-3 py-2"
                    value={currentUser}
                    onChange={(e) => setCurrentUser(e.target.value as UserId)}
                >
                    {users.map((u) => (
                        <option key={u} value={u}>{u}</option>
                    ))}
                </select>
            </div>

            <div>
                <h3 className="font-semibold mb-2">2. Choose your Channel</h3>
                <ul className="space-y-1">
                    {channels.map((c) => {
                        const selected = currentChannel === c.id;
                        return (
                            <li key={c.id}>
                                <button
                                    type="button"
                                    aria-pressed={selected}
                                    className={[
                                        "w-full text-left px-3 py-2 rounded-xl transition",
                                        "hover:bg-black/5 dark:hover:bg-white/10",
                                        selected
                                            ? "bg-black/5 dark:bg-white/10 ring-2 ring-sky-500 ring-offset-1 ring-offset-transparent"
                                            : "ring-1 ring-transparent"
                                    ].join(" ")}
                                    onClick={() => setCurrentChannel(c.id)}
                                >
                                    {c.name}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </aside>
    );
};
