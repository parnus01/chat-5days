import { Sidebar } from "./components/Sidebar";
import { ChatWindow } from "./components/ChatWindow";


export default function App() {
    return (
        <div className="min-h-screen grid grid-cols-[18rem_1fr]">
            <Sidebar />
            <ChatWindow />
        </div>
    );
}