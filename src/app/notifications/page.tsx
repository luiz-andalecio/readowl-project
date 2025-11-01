"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/ui/navbar/Navbar";
import { BreadcrumbAuto } from "@/components/ui/navbar/Breadcrumb";
import NotificationCard, { type Notification } from "@/components/ui/notifications/NotificationCard";
import { CheckSquare, Trash2 } from "lucide-react";
import Modal from "@/components/ui/modal/Modal";
import { slugify } from "@/lib/slug";

// Simulação: buscar notificações do backend
type RawNotification = {
    id: string;
    type?: string; // BOOK_COMMENT | CHAPTER_COMMENT | COMMENT_REPLY | NEW_CHAPTER
    bookCoverUrl?: string;
    bookTitle?: string;
    chapterTitle?: string;
    authorName?: string;
    commenterName?: string;
    commentContent?: string;
    replyContent?: string;
    originalComment?: string;
    chapterSnippet?: string;
    createdAt: string;
};

async function fetchNotifications(): Promise<Notification[]> {
    const res = await fetch("/api/notifications");
    const data = await res.json();
    const arr: RawNotification[] = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
    if (!Array.isArray(arr)) return [];
    return arr.map((n) => ({
            id: n.id,
            type: n.type as Notification["type"],
            bookCoverUrl: n.bookCoverUrl || "",
            bookTitle: n.bookTitle || "",
            chapterTitle: n.chapterTitle,
            authorName: n.authorName || n.commenterName || "",
            commenterName: n.commenterName,
            commentContent: n.commentContent,
            replyContent: n.replyContent,
            originalComment: n.originalComment,
            chapterSnippet: n.chapterSnippet,
            createdAt: n.createdAt,
            checked: false,
        }));
}

export default function Notifications() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [showModal, setShowModal] = useState(false);
    const [deleteAll, setDeleteAll] = useState(false);
    const router = useRouter();

    useEffect(() => {
        fetchNotifications().then(setNotifications);
    }, []);

    const handleCheck = (id: string, checked: boolean) => {
        setSelected(prev => {
            const next = new Set(prev);
            if (checked) {
                next.add(id);
            } else {
                next.delete(id);
            }
            return next;
        });
        // optimistic update backend
        fetch(`/api/notifications/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checked }) }).catch(() => {});
    };
    const handleDelete = (id: string) => {
        setSelected(new Set([id]));
        setDeleteAll(false);
        setShowModal(true);
    };
    const handleDeleteAll = () => {
        setDeleteAll(true);
        setShowModal(true);
    };
    const confirmDelete = async () => {
        const ids = Array.from(selected);
        // optimistic ui
        setNotifications(n => n.filter(noti => !selected.has(noti.id)));
        // backend
        await fetch('/api/notifications', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) }).catch(() => {});
        setSelected(new Set());
        setShowModal(false);
        setDeleteAll(false);
    };
    const cancelDelete = () => {
        setShowModal(false);
        setDeleteAll(false);
    };
    const handleSelectAll = () => {
        setSelected(new Set(notifications.map(n => n.id)));
    };

    function navigateFromCard(n: Notification) {
        // BOOK_COMMENT -> livro na aba de comentários
        if (n.type === "BOOK_COMMENT") {
            if (n.bookTitle) router.push(`/library/books/${slugify(n.bookTitle)}?tab=comments`);
            return;
        }
        // CHAPTER_COMMENT -> capítulo comentado (na mesma página o CommentsList é exibido)
        if (n.type === "CHAPTER_COMMENT") {
            if (n.bookTitle && n.chapterTitle) router.push(`/library/books/${slugify(n.bookTitle)}/${slugify(n.chapterTitle)}?tab=comments`);
            return;
        }
        // NEW_CHAPTER -> vai direto para o capítulo lançado
        if (n.type === "NEW_CHAPTER") {
            if (n.bookTitle && n.chapterTitle) router.push(`/library/books/${slugify(n.bookTitle)}/${slugify(n.chapterTitle)}`);
            return;
        }
    }

    return (
        <>
            <Navbar />
            <div className="w-full flex justify-center mt-14 sm:mt-16">
                <BreadcrumbAuto anchor="static" base="/home" labelMap={{ notifications: "Notificações" }} />
            </div>
            <main className="min-h-screen flex flex-col items-center">
                <div className="w-full max-w-3xl mx-auto px-2 py-6">
                    <div className="flex justify-end gap-2 mb-4">
                        <button
                            className="flex items-center gap-2 px-3 py-2 rounded bg-white border border-readowl-purple/30 shadow hover:bg-readowl-purple-extralight/60 transition text-readowl-purple-extradark font-semibold"
                            onClick={handleSelectAll}
                            aria-label="Selecionar tudo"
                        >
                            <CheckSquare size={20} /> Selecionar tudo
                        </button>
                        <button
                            className="flex items-center gap-2 px-3 py-2 rounded bg-white border border-red-200 shadow hover:bg-red-50 transition text-red-600 font-semibold disabled:opacity-50"
                            onClick={handleDeleteAll}
                            disabled={selected.size === 0}
                            aria-label="Excluir selecionados"
                        >
                            <Trash2 size={20} /> Excluir selecionados
                        </button>
                    </div>
                    {/* Render cards de notificações */}
                    <div>
                        {notifications.length === 0 ? (
                            <div className="text-center text-gray-500 py-8">Nenhuma notificação encontrada.</div>
                        ) : (
                            notifications.map(noti => (
                                <NotificationCard
                                    key={noti.id}
                                    notification={{ ...noti, checked: selected.has(noti.id) }}
                                    onCheck={handleCheck}
                                    onDelete={handleDelete}
                                    onClick={() => navigateFromCard(noti)}
                                />
                            ))
                        )}
                    </div>
                </div>
                {/* Modal de confirmação */}
                <Modal
                  open={showModal}
                  onClose={cancelDelete}
                  title="Confirmar exclusão"
                  widthClass="max-w-sm"
                >
                  <p>
                    Tem certeza que deseja excluir {deleteAll ? "todas as notificações selecionadas" : "esta notificação"}? Essa ação não pode ser desfeita.
                  </p>
                  <div className="flex justify-end gap-2">
                    <button className="px-4 py-2 rounded bg-white border border-readowl-purple/30 text-readowl-purple-extradark" onClick={cancelDelete}>Cancelar</button>
                    <button className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white" onClick={confirmDelete}>Excluir</button>
                  </div>
                </Modal>
            </main>
        </>
    );
}