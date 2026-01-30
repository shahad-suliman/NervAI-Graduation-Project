import { MessageSquarePlus, Plus, User, LogOut, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";



export function Sidebar({ recentChats, onNewChat, onSelectChat, activeChat }) {
  return (
    <div className="w-80 h-screen bg-gradient-sidebar border-r border-border flex flex-col">
      {/* Logo */}
      <div className=" border-b border-border">
        <div className="flex items-center justify-center">
       
            <img src="/Logo.png" alt="" className="w-40 h-40" />
          
        
        </div>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <Button 
          onClick={onNewChat}
          variant="outline" 
          className="w-full justify-start gap-2 border-border hover:bg-muted transition-all duration-200"
        >
          <MessageSquarePlus className="w-4 h-4" />
         <span className="">New Chat</span> 
        </Button>
      </div>

      {/* Recent Chats */}
      <div className="flex-1 px-4">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Plus className="w-3 h-3" />
            Recent
          </h3>
          <div className="space-y-2">
            {recentChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => onSelectChat(chat.id)}
                className={`w-full text-left p-3 rounded-md text-sm transition-all duration-200 flex items-center justify-between ${
                  activeChat === chat.id 
                    ? 'bg-primary text-primary-foreground shadow-soft' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="truncate">{chat.name}</span>
                {activeChat === chat.id && (
                  <div className="w-2 h-2 bg-primary-foreground rounded-full"></div>
                )}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Admin Section */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted transition-all duration-200 cursor-pointer">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-muted-foreground" />
            </div>
            <span className="text-md font-bold text-foreground">Admin</span>
          </div>
          <LogOut className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    </div>
  );
}