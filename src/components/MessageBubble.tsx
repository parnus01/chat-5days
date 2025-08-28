import React from "react";
import type {Message} from "../types";
import {formatTime} from "../lib/time.ts";


export const MessageBubble: React.FC<{ msg: Message; me: boolean }> = ({msg, me}) => {
    const status = msg._localStatus ?? "sent";
    return (
        <div className={`flex gap-2 items-end ${me ? "justify-end" : ""}`}>
            {!me && <div
                className="h-8 w-8 rounded-full bg-sky-400/80 flex items-center justify-center text-white text-xs font-bold">{msg.userId[0]}</div>}
            <div
                className={`max-w-[70%] rounded-2xl px-4 py-2 shadow ${me ? "bg-sky-50 dark:bg-sky-900/30" : "bg-white dark:bg-neutral-800"}`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
            </div>
            <div className="flex flex-col items-center text-[11px] opacity-70 min-w-12">
                <span>{formatTime(msg.datetime)}</span>
                {status === "pending" && <span className="text-amber-600">⏳ Pending</span>}
                {status === "error" && <span className="text-red-600">● Error</span>}
                {status === "sent" && <span className="text-emerald-600">✔ Sent</span>}
            </div>
            {me && <div
                className="h-8 w-8 rounded-full bg-emerald-500/80 flex items-center justify-center text-white text-xs font-bold">{msg.userId[0]}</div>}
        </div>
    );
};