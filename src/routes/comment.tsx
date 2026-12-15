import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquareText, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  Field,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { YoutubeCommentItem, YoutubeCommentStatus } from "@/lib/studio-types";

export const Route = createFileRoute("/comment")({
  head: () => ({
    meta: [
      { title: "YT Comment — Studio Konten AI" },
      {
        name: "description",
        content: "Kelola catatan komentar penonton dan siapkan draf balasan.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={MessageSquareText}
        eyebrow="Community Management"
        title="YT Comment"
        description="Catat komentar penonton, kelompokkan kebutuhan mereka, susun balasan, dan lacak tindak lanjut."
      />
      <ProjectWorkspace render={() => <CommentWorkspace />} />
    </>
  ),
});

const CATEGORIES = ["question", "positive", "negative", "request", "other"] as const;
const STATUSES = ["new", "drafted", "replied", "ignored"] as const;

const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  question: "Pertanyaan",
  positive: "Apresiasi",
  negative: "Kritik",
  request: "Permintaan",
  other: "Lainnya",
};

const STATUS_LABELS: Record<YoutubeCommentStatus, string> = {
  new: "Baru",
  drafted: "Draf dibuat",
  replied: "Sudah dibalas",
  ignored: "Tidak ditindaklanjuti",
};

function suggestedReply(category: YoutubeCommentItem["category"]) {
  const replies = {
    question: "Terima kasih sudah bertanya! Kami akan menjawabnya secara spesifik di sini.",
    positive: "Terima kasih sudah menonton dan mendukung channel ini! ❤️",
    negative: "Terima kasih sudah menyampaikan masukan. Kami akan menjadikannya bahan evaluasi.",
    request: "Terima kasih untuk idenya! Akan kami pertimbangkan untuk konten berikutnya.",
    other: "Terima kasih sudah ikut berdiskusi di sini!",
  };
  return replies[category];
}

function CommentWorkspace() {
  const { active, updateActive } = useStudio();
  const comments = active?.youtubeComments ?? [];
  const [author, setAuthor] = useState("");
  const [comment, setComment] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("question");

  useEffect(() => {
    setAuthor("");
    setComment("");
    setCategory("question");
  }, [active?.id]);

  if (!active) return null;

  const save = (next: YoutubeCommentItem[]) => updateActive({ youtubeComments: next });
  const addComment = () => {
    if (!comment.trim()) {
      toast.error("Masukkan isi komentar terlebih dahulu");
      return;
    }
    const item: YoutubeCommentItem = {
      id: crypto.randomUUID(),
      author: author.trim() || "Penonton",
      comment: comment.trim(),
      category,
      replyDraft: "",
      status: "new",
    };
    save([item, ...comments]);
    setAuthor("");
    setComment("");
    setCategory("question");
    toast.success("Komentar ditambahkan ke daftar kerja");
  };

  const updateComment = (id: string, patch: Partial<YoutubeCommentItem>) => {
    save(comments.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeComment = (id: string) => {
    save(comments.filter((item) => item.id !== id));
  };

  const counts = {
    new: comments.filter((item) => item.status === "new").length,
    drafted: comments.filter((item) => item.status === "drafted").length,
    replied: comments.filter((item) => item.status === "replied").length,
    ignored: comments.filter((item) => item.status === "ignored").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{comments.length} komentar dicatat</Badge>
        <Badge variant="secondary">{counts.new} baru</Badge>
        <Badge variant="secondary">{counts.drafted} draf</Badge>
        <Badge variant="secondary">{counts.replied} dibalas</Badge>
        <Badge variant="secondary">{counts.ignored} diabaikan</Badge>
      </div>

      <Panel title="Tambahkan komentar">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nama akun penonton (opsional)">
            <Input
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              placeholder="Nama akun"
            />
          </Field>
          <Field label="Kategori komentar">
            <SimpleSelect
              value={category}
              onChange={(value) => setCategory(value as (typeof CATEGORIES)[number])}
              options={CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }))}
              ariaLabel="Kategori komentar"
            />
          </Field>
        </div>
        <Field label="Isi komentar">
          <Textarea
            className="mt-2"
            rows={3}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Tempel komentar dari YouTube di sini..."
          />
        </Field>
        <Button className="mt-3" variant="hero" onClick={addComment}>
          <Plus /> Tambahkan ke daftar
        </Button>
      </Panel>

      <Panel
        title="Daftar komentar"
        aside={<Badge variant="outline">{comments.length} item</Badge>}
      >
        {comments.length ? (
          <div className="space-y-4">
            {comments.map((item) => (
              <article key={item.id} className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm">{item.author}</strong>
                  <Badge variant="secondary">{CATEGORY_LABELS[item.category]}</Badge>
                  <span className="flex-1" />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus komentar"
                    onClick={() => removeComment(item.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <p className="whitespace-pre-wrap text-sm">{item.comment}</p>
                <div className="grid gap-3 md:grid-cols-[1fr_190px]">
                  <Field label="Draf balasan">
                    <Textarea
                      rows={3}
                      value={item.replyDraft}
                      onChange={(event) =>
                        updateComment(item.id, {
                          replyDraft: event.target.value,
                          status: event.target.value.trim() ? "drafted" : "new",
                        })
                      }
                      placeholder="Tulis balasan yang sesuai konteks..."
                    />
                  </Field>
                  <div className="space-y-3">
                    <Field label="Status">
                      <SimpleSelect
                        value={item.status}
                        onChange={(value) =>
                          updateComment(item.id, { status: value as YoutubeCommentStatus })
                        }
                        options={STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
                        ariaLabel="Status komentar"
                      />
                    </Field>
                    <Button
                      className="w-full"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        updateComment(item.id, {
                          replyDraft: suggestedReply(item.category),
                          status: "drafted",
                        })
                      }
                    >
                      Buat draf balasan
                    </Button>
                    {item.replyDraft && <CopyButton text={item.replyDraft} label="Salin balasan" />}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Belum ada komentar. Tempel komentar YouTube untuk mulai menyusun balasan.
          </p>
        )}
      </Panel>

      <Panel title="Status integrasi">
        <p className="text-sm text-muted-foreground">
          Modul ini menyimpan komentar yang Anda masukkan dan membantu menyiapkan draf balasan untuk
          disalin ke YouTube Studio. Pengambilan komentar, moderasi, dan pengiriman balasan otomatis
          belum terhubung; itu memerlukan OAuth serta YouTube Data API.
        </p>
      </Panel>
    </div>
  );
}
