import React, {useEffect} from "react";
import {useQuery, useLazyQuery, useMutation} from "@apollo/client/react";
import {
    FETCH_LATEST_MESSAGES,
    FETCH_MORE_MESSAGES,
    POST_MESSAGE,
} from "../graphql/operations";
import {useChatStore} from "../store/chatStore";
import type {Message} from "../types";
import {MessageBubble} from "./MessageBubble";

type FetchLatestResult = { fetchLatestMessages: Message[] };
type FetchLatestVars = { channelId: string };
type FetchMoreResult = { fetchMoreMessages: Message[] };
type FetchMoreVars = { channelId: string; messageId: string; old: boolean };
type PostMessageResult = { postMessage: Message };
type PostMessageVars = { channelId: string; text: string; userId: string };

export const ChatWindow: React.FC = () => {
    const currentChannel = useChatStore((s) => s.currentChannel);
    const currentUser = useChatStore((s) => s.currentUser);
    const drafts = useChatStore((s) => s.drafts);
    const optimisticMap = useChatStore((s) => s.optimistic);
    const setDraft = useChatStore((s) => s.setDraft);
    const addOptimistic = useChatStore((s) => s.addOptimistic);
    const updateOptimistic = useChatStore((s) => s.updateOptimistic);
    const scrollerRef = React.useRef<HTMLDivElement | null>(null);
    const draftKey = `${currentUser}:${currentChannel}`;
    const draft = drafts[draftKey] || "";

    const [list, setList] = React.useState<Message[]>([]);
    const optimistic = React.useMemo<Message[]>(
        () => optimisticMap[currentChannel] ?? [],
        [optimisticMap, currentChannel]
    );


    const [hasOlder, setHasOlder] = React.useState(true);
    const [hasNewer, setHasNewer] = React.useState(false);


    const {data, loading, error} = useQuery<FetchLatestResult, FetchLatestVars>(
        FETCH_LATEST_MESSAGES,
        {variables: {channelId: currentChannel}, fetchPolicy: "no-cache"}
    );

    useEffect(() => {
        setList(data?.fetchLatestMessages ?? []);
        setHasOlder(true);
        setHasNewer(false);
    }, [currentChannel, data?.fetchLatestMessages]);


    const [runFetchMore] = useLazyQuery<FetchMoreResult, FetchMoreVars>(
        FETCH_MORE_MESSAGES,
        {fetchPolicy: "no-cache"}
    );

    const [postMessage] = useMutation<PostMessageResult, PostMessageVars>(
        POST_MESSAGE
    );

    const messages = React.useMemo<Message[]>(() => {
        const delivered = new Set(list.map((m) => m.messageId));
        const extraOptimistic = optimistic.filter((m) => !delivered.has(m.messageId));
        const merged = [...list, ...extraOptimistic].sort(
            (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
        );
        const seen = new Set<string>();
        return merged.filter((m) => (seen.has(m.messageId) ? false : (seen.add(m.messageId), true)));
    }, [list, optimistic]);

    useEffect(() => {
        if (scrollerRef.current) {
            scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
        }
    }, [messages])

    const topId = messages[0]?.messageId;
    const bottomId = messages[messages.length - 1]?.messageId;

    const mergePage = (incoming: Message[], direction: "older" | "newer") => {
        setList((prev) => {
            const map = new Map(prev.map((m) => [m.messageId, m]));
            for (const m of incoming) map.set(m.messageId, m);
            const combined = direction === "older"
                ? [...incoming, ...prev]
                : [...prev, ...incoming];
            const out: Message[] = [];
            const seen = new Set<string>();
            for (const m of combined) {
                if (!seen.has(m.messageId)) {
                    seen.add(m.messageId);
                    out.push(map.get(m.messageId)!);
                }
            }
            return out.sort((a, b) =>
                new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
            );
        });
    };

    const handleFetchOlder = async () => {
        if (!topId) return;
        const res = await runFetchMore({
            variables: {channelId: currentChannel, messageId: topId, old: true},
        });
        const got = res.data?.fetchMoreMessages ?? [];
        if (got.length === 0) setHasOlder(false);
        else {
            mergePage(got, "older");
            setHasNewer(true);
        }
    };

    const handleFetchNewer = async () => {
        if (!bottomId) return;
        const res = await runFetchMore({
            variables: {channelId: currentChannel, messageId: bottomId, old: false},
        });
        const got = res.data?.fetchMoreMessages ?? [];
        if (got.length === 0) setHasNewer(false);
        else mergePage(got, "newer");
    };

    const handleSend = async () => {
        const text = draft.trim();
        if (!text) return;

        const tempId = `temp-${Date.now()}`;
        const pending: Message = {
            messageId: tempId,
            _tempId: tempId,
            text,
            userId: currentUser,
            datetime: new Date().toISOString(),
            _localStatus: "pending",
        };

        addOptimistic(currentChannel, pending);
        setDraft(draftKey, "");

        try {
            const res = await postMessage({
                variables: {channelId: currentChannel, text, userId: currentUser},
            });
            const saved = res.data?.postMessage;
            if (saved) {
                updateOptimistic(currentChannel, (list) =>
                    list.filter((m) => m._tempId !== tempId)
                );
                setList((prev) => {
                    const exists = prev.some((m) => m.messageId === saved.messageId);
                    return exists ? prev : [...prev, saved].sort(
                        (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
                    );
                });
                setHasNewer(false);
                setHasOlder(true);
            }
        } catch (e) {
            console.error("postMessage failed", e);
            updateOptimistic(currentChannel, (list) =>
                list.map((m) =>
                    m._tempId === tempId ? {...m, _localStatus: "error"} : m
                )
            );
        }
    };

    const retrySend = async (msg: Message) => {
        try {
            const res = await postMessage({
                variables: {channelId: currentChannel, text: msg.text, userId: currentUser},
            });
            const saved = res.data?.postMessage;
            if (saved) {
                updateOptimistic(currentChannel, (list) =>
                    list.filter((m) => m._tempId !== msg._tempId)
                );
                setList((prev) => {
                    const exists = prev.some((m) => m.messageId === saved.messageId);
                    return exists ? prev : [...prev, saved].sort(
                        (a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime()
                    );
                });
            }
        } catch (e) {
            console.error("postMessage failed", e);
        }
    };

    return (
        <section className="flex-1 flex flex-col max-h-[1200px]">
            <div className="flex items-center justify-between px-4 py-2 border-b border-black/10 dark:border-white/10">
                <h2 className="font-semibold">
                    {currentChannel === "1" ? "General Channel" :
                        currentChannel === "2" ? "Technology Channel" : "LGTM Channel"}
                </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-neutral-900" ref={scrollerRef}>
                <div className="flex justify-center">
                    {hasOlder && messages.length >= 10 && (
                        <button onClick={handleFetchOlder}
                                className="px-3 py-1 text-sm rounded-xl bg-white dark:bg-neutral-800 shadow">
                            Read More ▲
                        </button>
                    )}
                </div>

                {loading && <div className="text-center text-sm opacity-70">Loading…</div>}
                {error && <div className="text-center text-sm text-red-600">Failed to load messages.</div>}

                <div className="space-y-3">
                    {messages.map((m) => (
                        <div key={m.messageId}>
                            <MessageBubble msg={m} me={m.userId === currentUser}/>
                            {m._localStatus === "error" && (
                                <div className="flex justify-end mt-1">
                                    <button className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30"
                                            onClick={() => retrySend(m)}>
                                        Retry send
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="flex justify-center">
                    {hasNewer && messages.length >= 10 && (
                        <button onClick={handleFetchNewer}
                                className="px-3 py-1 text-sm rounded-xl bg-white dark:bg-neutral-800 shadow">
                            Read More ▼
                        </button>
                    )}
                </div>
            </div>

            <div className="border-t border-black/10 dark:border-white/10 p-4 space-y-2">
        <textarea
            className="w-full min-h-24 rounded-2xl border bg-white dark:bg-neutral-900 p-3"
            placeholder="Type your message here…"
            value={draft}
            onChange={(e) => setDraft(draftKey, e.target.value)}
        />
                <div className="flex justify-end">
                    <button onClick={handleSend}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-sky-600 text-white hover:bg-sky-700">
                        Send Message
                    </button>
                </div>
            </div>
        </section>
    );
};
