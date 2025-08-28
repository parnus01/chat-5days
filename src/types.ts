export type UserId = "Sam" | "Russell" | "Joyse";
export type ChannelId = "1" | "2" | "3";

export type Message = {
    messageId: string;
    text: string;
    datetime: string;
    userId: UserId;
    _localStatus?: "sent" | "pending" | "error";
    _tempId?: string;
};
