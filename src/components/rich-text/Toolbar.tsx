"use client"

import * as React from "react"
import type { Editor } from "@tiptap/react"
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AtSign,
  Bold,
  Calendar,
  CaseSensitive,
  Check,
  CheckSquare,
  ChevronRightSquare,
  Code,
  Code2,
  Eraser,
  Heading,
  Highlighter,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Info,
  Italic,
  Keyboard,
  Languages,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  Palette,
  Paperclip,
  Quote,
  Redo,
  Search,
  Sigma,
  Smile,
  SpellCheck,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table,
  Type,
  Underline as UnderlineIcon,
  Undo,
  Video,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type {
  AttachableFileItem,
  RichTextVariant,
  ToolbarItemKey,
} from "@/types/rich-text"
import { ColorPicker } from "./ColorPicker"
import { EmojiPicker } from "./EmojiPicker"
import { LinkPopover } from "./LinkPopover"
import { TablePicker } from "./TablePicker"
import { toYouTubeEmbedUrl } from "./utils"
import { cn } from "cn"

const FONT_FAMILIES = [
  { label: "Default", value: "" },
  { label: "Sans", value: "Inter, ui-sans-serif, system-ui, sans-serif" },
  { label: "Serif", value: "Georgia, Cambria, serif" },
  { label: "Mono", value: "ui-monospace, SFMono-Regular, monospace" },
]

const FONT_SIZES = ["12px", "14px", "16px", "18px", "22px", "28px"]
const LINE_HEIGHTS = ["1.25", "1.5", "1.75", "2.0"]
const TEXT_COLOR_PRESETS = [
  { label: "Default", value: "" },
  { label: "Slate", value: "#475569" },
  { label: "Red", value: "#dc2626" },
  { label: "Amber", value: "#d97706" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#2563eb" },
  { label: "Purple", value: "#9333ea" },
]
const HIGHLIGHT_PRESETS = [
  { label: "None", value: "" },
  { label: "Yellow", value: "#fef08a" },
  { label: "Green", value: "#bbf7d0" },
  { label: "Blue", value: "#bfdbfe" },
  { label: "Pink", value: "#fbcfe8" },
  { label: "Orange", value: "#fed7aa" },
]

/** Priority order for adaptive single-line toolbar rendering (mention, attachment, and fullscreen stay pinned and never overflow into More tools) */
const ORDERED_TOOLS: ToolbarItemKey[] = [
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "bulletList",
  "orderedList",
  "link",
  "emoji",
  "undo",
  "redo",
  "heading",
  "textColor",
  "highlight",
  "align",
  "taskList",
  "blockquote",
  "codeBlock",
  "image",
  "table",
  "youtube",
  "horizontalRule",
  "fontFamily",
  "fontSize",
  "lineHeight",
  "subscript",
  "superscript",
  "indent",
  "textTransform",
  "clearFormat",
  "callout",
  "details",
  "math",
  "date",
  "findReplace",
  "spellcheck",
  "direction",
  "shortcuts",
]

const ICON_BTN_SLOT_PX = 28

function getToolWidthPx(key: ToolbarItemKey): number {
  if (key === "indent") return ICON_BTN_SLOT_PX * 2
  return ICON_BTN_SLOT_PX
}

interface ToolbarProps {
  editor: Editor
  variant: RichTextVariant
  toolbarItems?: ToolbarItemKey[]
  disabled?: boolean
  onPickImage: () => void
  onPickAttachment: () => void
  attachableFiles?: AttachableFileItem[]
  attachedFileIds?: string[]
  onToggleAttachFile?: (file: AttachableFileItem) => void
  onOpenFindReplace: () => void
  onOpenShortcuts: () => void
  spellCheck: boolean
  onToggleSpellCheck: () => void
  dir: "ltr" | "rtl"
  onToggleDir: () => void
  isFullscreen: boolean
  onToggleFullscreen: () => void
}

function getDefaultItems(variant: RichTextVariant): Set<ToolbarItemKey> {
  if (variant === "minimal") {
    return new Set(["bold", "italic", "link", "bulletList", "orderedList"])
  }
  if (variant === "compact") {
    return new Set([
      "undo",
      "redo",
      "bold",
      "italic",
      "underline",
      "strike",
      "code",
      "clearFormat",
      "bulletList",
      "orderedList",
      "link",
      "emoji",
      "spellcheck",
      "fullscreen",
      "shortcuts",
    ])
  }
  // Full and comment variants include all formatting & advanced tools;
  // mention & attachment are only enabled in task comment editor (variant="comment")
  return new Set<ToolbarItemKey>([
    "undo",
    "redo",
    "heading",
    "fontFamily",
    "fontSize",
    "lineHeight",
    "bold",
    "italic",
    "underline",
    "strike",
    "code",
    "highlight",
    "subscript",
    "superscript",
    "textColor",
    "textTransform",
    "clearFormat",
    "align",
    "indent",
    "bulletList",
    "orderedList",
    "taskList",
    "blockquote",
    "codeBlock",
    "horizontalRule",
    "link",
    "image",
    "youtube",
    "table",
    "callout",
    "details",
    "math",
    "date",
    "emoji",
    "findReplace",
    "spellcheck",
    "direction",
    "fullscreen",
    "shortcuts",
    ...(variant === "comment"
      ? (["mention", "attachment"] as const)
      : []),
  ])
}

interface TBtnProps {
  active?: boolean
  disabled?: boolean
  onClick?: () => void
  label: string
  shortcut?: string
  children: React.ReactNode
}

function TBtn({
  active = false,
  disabled = false,
  onClick,
  label,
  shortcut,
  children,
}: TBtnProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={disabled}
          onClick={onClick}
          aria-label={label}
          aria-pressed={active}
          className={cn(
            "shrink-0",
            active && "bg-primary/15 text-primary hover:bg-primary/20"
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-[11px]">
        <span>{label}</span>
        {shortcut ? (
          <span className="ml-1.5 font-mono text-[10px] opacity-75">
            {shortcut}
          </span>
        ) : null}
      </TooltipContent>
    </Tooltip>
  )
}

export function Toolbar({
  editor,
  variant,
  toolbarItems,
  disabled = false,
  onPickImage,
  onPickAttachment,
  attachableFiles,
  attachedFileIds,
  onToggleAttachFile,
  onOpenFindReplace,
  onOpenShortcuts,
  spellCheck,
  onToggleSpellCheck,
  dir,
  onToggleDir,
  isFullscreen,
  onToggleFullscreen,
}: ToolbarProps) {
  const [youtubeOpen, setYoutubeOpen] = React.useState(false)
  const [youtubeUrl, setYoutubeUrl] = React.useState("")
  const [youtubeError, setYoutubeError] = React.useState("")
  const [attachOpen, setAttachOpen] = React.useState(false)
  const [attachQuery, setAttachQuery] = React.useState("")
  const [toolbarWidth, setToolbarWidth] = React.useState<number>(0)

  const toolbarRef = React.useRef<HTMLDivElement | null>(null)

  React.useLayoutEffect(() => {
    const el = toolbarRef.current
    if (!el) return
    const updateWidth = () => {
      setToolbarWidth(el.clientWidth)
    }
    updateWidth()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const filteredAttachableFiles = React.useMemo(() => {
    if (!attachableFiles) return []
    const q = attachQuery.trim().toLowerCase()
    if (!q) return attachableFiles
    return attachableFiles.filter((f) => f.name.toLowerCase().includes(q))
  }, [attachableFiles, attachQuery])

  const enabled = React.useMemo(
    () =>
      toolbarItems
        ? new Set<ToolbarItemKey>(toolbarItems)
        : getDefaultItems(variant),
    [variant, toolbarItems]
  )

  const has = (key: ToolbarItemKey) => enabled.has(key)

  const orderedEnabledTools = React.useMemo(
    () => ORDERED_TOOLS.filter((k) => enabled.has(k)),
    [enabled]
  )

  const { inlineTools, overflowTools } = React.useMemo(() => {
    const effectiveWidth = toolbarWidth > 0 ? toolbarWidth : 360
    const horizontalPadding = 16 // px-2
    const pinnedCount =
      (enabled.has("mention") ? 1 : 0) +
      (enabled.has("attachment") ? 1 : 0) +
      (enabled.has("fullscreen") ? 1 : 0)
    const pinnedReserve = pinnedCount > 0 ? pinnedCount * ICON_BTN_SLOT_PX + 4 : 0
    const availableNoMore = Math.max(
      0,
      effectiveWidth - horizontalPadding - pinnedReserve
    )

    const totalNeeded = orderedEnabledTools.reduce(
      (sum, key) => sum + getToolWidthPx(key),
      0
    )

    if (totalNeeded <= availableNoMore) {
      return {
        inlineTools: orderedEnabledTools,
        overflowTools: [] as ToolbarItemKey[],
      }
    }

    const availableWithMore = Math.max(0, availableNoMore - (ICON_BTN_SLOT_PX + 4))
    const inline: ToolbarItemKey[] = []
    const overflow: ToolbarItemKey[] = []
    let used = 0

    for (const key of orderedEnabledTools) {
      const w = getToolWidthPx(key)
      if (overflow.length === 0 && used + w <= availableWithMore) {
        inline.push(key)
        used += w
      } else {
        overflow.push(key)
      }
    }

    return { inlineTools: inline, overflowTools: overflow }
  }, [toolbarWidth, orderedEnabledTools, enabled])

  function transformSelectedText(mode: "upper" | "lower" | "cap") {
    const { from, to, empty } = editor.state.selection
    if (empty) return
    const text = editor.state.doc.textBetween(from, to, " ")
    const transformed =
      mode === "upper"
        ? text.toUpperCase()
        : mode === "lower"
          ? text.toLowerCase()
          : text.replace(/\b\w/g, (ch) => ch.toUpperCase())
    editor.chain().focus().insertContentAt({ from, to }, transformed).run()
  }

  function handleInsertYoutube(e: React.FormEvent) {
    e.preventDefault()
    const embed = toYouTubeEmbedUrl(youtubeUrl)
    if (!embed) {
      setYoutubeError("Enter a valid YouTube or Vimeo URL")
      return
    }
    editor.chain().focus().setYoutubeVideo({ src: embed }).run()
    setYoutubeUrl("")
    setYoutubeError("")
    setYoutubeOpen(false)
  }

  function handleToolbarKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    const buttons = Array.from(
      toolbarRef.current?.querySelectorAll<HTMLButtonElement>(
        "button:not([disabled])"
      ) ?? []
    )
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (idx === -1) return
    e.preventDefault()
    const nextIdx =
      e.key === "ArrowRight"
        ? (idx + 1) % buttons.length
        : (idx - 1 + buttons.length) % buttons.length
    buttons[nextIdx]?.focus()
  }

  function renderInlineTool(key: ToolbarItemKey): React.ReactNode {
    switch (key) {
      case "bold":
        return (
          <TBtn
            key={key}
            label="Bold"
            shortcut="Ctrl+B"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="size-3.5" />
          </TBtn>
        )
      case "italic":
        return (
          <TBtn
            key={key}
            label="Italic"
            shortcut="Ctrl+I"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-3.5" />
          </TBtn>
        )
      case "underline":
        return (
          <TBtn
            key={key}
            label="Underline"
            shortcut="Ctrl+U"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="size-3.5" />
          </TBtn>
        )
      case "strike":
        return (
          <TBtn
            key={key}
            label="Strikethrough"
            shortcut="Ctrl+Shift+S"
            active={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="size-3.5" />
          </TBtn>
        )
      case "code":
        return (
          <TBtn
            key={key}
            label="Inline Code"
            shortcut="Ctrl+E"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code className="size-3.5" />
          </TBtn>
        )
      case "bulletList":
        return (
          <TBtn
            key={key}
            label="Bullet List"
            shortcut="Ctrl+Shift+8"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="size-3.5" />
          </TBtn>
        )
      case "orderedList":
        return (
          <TBtn
            key={key}
            label="Ordered List"
            shortcut="Ctrl+Shift+7"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="size-3.5" />
          </TBtn>
        )
      case "link":
        return (
          <LinkPopover
            key={key}
            editor={editor}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Insert Link"
                title="Insert Link (Ctrl+K)"
                className={cn(
                  "shrink-0",
                  editor.isActive("link") && "bg-primary/15 text-primary"
                )}
              >
                <Link2 className="size-3.5" />
              </Button>
            }
          />
        )
      case "emoji":
        return (
          <EmojiPicker
            key={key}
            onSelect={(emoji) =>
              editor.chain().focus().insertContent(`${emoji} `).run()
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Insert Emoji"
                title="Insert Emoji"
                className="shrink-0"
              >
                <Smile className="size-3.5" />
              </Button>
            }
          />
        )
      case "mention":
        return (
          <TBtn
            key={key}
            label="Mention (@)"
            onClick={() => editor.chain().focus().insertContent("@").run()}
          >
            <AtSign className="size-3.5" />
          </TBtn>
        )
      case "attachment":
        return attachableFiles !== undefined && onToggleAttachFile ? (
          <Popover key={key} open={attachOpen} onOpenChange={setAttachOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Attach task file"
                title="Attach task file"
                className="shrink-0"
              >
                <Paperclip className="size-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-1.5">
              <Input
                value={attachQuery}
                onChange={(e) => setAttachQuery(e.target.value)}
                placeholder="Filter task files..."
                className="mb-1.5 h-7 text-xs"
              />
              <div className="max-h-44 space-y-0.5 overflow-y-auto">
                {filteredAttachableFiles.length === 0 ? (
                  <p className="py-2 text-center text-xs text-muted-foreground">
                    {attachableFiles.length === 0
                      ? "No files attached to this task"
                      : "No matching files"}
                  </p>
                ) : (
                  filteredAttachableFiles.map((file) => {
                    const isSelected =
                      attachedFileIds?.includes(file.id) ?? false
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => {
                          onToggleAttachFile(file)
                          setAttachOpen(false)
                          setAttachQuery("")
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isSelected && "bg-primary/10 text-primary"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Paperclip className="size-3 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {file.name}
                            </div>
                            {file.size || file.subtitle ? (
                              <div className="truncate text-[10px] text-muted-foreground">
                                {[file.size, file.subtitle]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </div>
                            ) : null}
                          </div>
                        </div>
                        {isSelected ? (
                          <Check className="size-3.5 shrink-0 text-primary" />
                        ) : null}
                      </button>
                    )
                  })
                )}
              </div>
            </PopoverContent>
          </Popover>
        ) : (
          <TBtn key={key} label="Attach File" onClick={onPickAttachment}>
            <Paperclip className="size-3.5" />
          </TBtn>
        )
      case "undo":
        return (
          <TBtn
            key={key}
            label="Undo"
            shortcut="Ctrl+Z"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo className="size-3.5" />
          </TBtn>
        )
      case "redo":
        return (
          <TBtn
            key={key}
            label="Redo"
            shortcut="Ctrl+Y"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo className="size-3.5" />
          </TBtn>
        )
      case "heading":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Block heading"
                title="Heading"
                className={cn(
                  "shrink-0",
                  editor.isActive("heading") && "bg-primary/15 text-primary"
                )}
              >
                <Heading className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              <DropdownMenuItem
                onClick={() => editor.chain().focus().setParagraph().run()}
              >
                Paragraph
              </DropdownMenuItem>
              {([1, 2, 3, 4, 5, 6] as const).map((lvl) => (
                <DropdownMenuItem
                  key={lvl}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: lvl }).run()
                  }
                >
                  Heading {lvl}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "textColor":
        return (
          <ColorPicker
            key={key}
            mode="text"
            currentColor={
              typeof editor.getAttributes("textStyle").color === "string"
                ? editor.getAttributes("textStyle").color
                : undefined
            }
            onSelect={(color) =>
              color
                ? editor.chain().focus().setColor(color).run()
                : editor.chain().focus().unsetColor().run()
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Text color"
                title="Text color"
                className="shrink-0"
              >
                <Palette className="size-3.5" />
              </Button>
            }
          />
        )
      case "highlight":
        return (
          <ColorPicker
            key={key}
            mode="highlight"
            currentColor={
              typeof editor.getAttributes("highlight").color === "string"
                ? editor.getAttributes("highlight").color
                : undefined
            }
            onSelect={(color) =>
              color
                ? editor.chain().focus().toggleHighlight({ color }).run()
                : editor.chain().focus().unsetHighlight().run()
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Highlight color"
                title="Highlight color"
                className={cn(
                  "shrink-0",
                  editor.isActive("highlight") && "bg-primary/15 text-primary"
                )}
              >
                <Highlighter className="size-3.5" />
              </Button>
            }
          />
        )
      case "align":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Text alignment"
                title="Alignment"
                className="shrink-0"
              >
                <AlignLeft className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="flex w-auto gap-1 p-1"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() =>
                  editor.chain().focus().setTextAlign("left").run()
                }
                aria-label="Align left"
              >
                <AlignLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() =>
                  editor.chain().focus().setTextAlign("center").run()
                }
                aria-label="Align center"
              >
                <AlignCenter className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() =>
                  editor.chain().focus().setTextAlign("right").run()
                }
                aria-label="Align right"
              >
                <AlignRight className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() =>
                  editor.chain().focus().setTextAlign("justify").run()
                }
                aria-label="Justify"
              >
                <AlignJustify className="size-3.5" />
              </Button>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "taskList":
        return (
          <TBtn
            key={key}
            label="Checklist"
            shortcut="Ctrl+Shift+9"
            active={editor.isActive("taskList")}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
          >
            <CheckSquare className="size-3.5" />
          </TBtn>
        )
      case "blockquote":
        return (
          <TBtn
            key={key}
            label="Blockquote"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-3.5" />
          </TBtn>
        )
      case "codeBlock":
        return (
          <TBtn
            key={key}
            label="Code Block"
            active={editor.isActive("codeBlock")}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <Code2 className="size-3.5" />
          </TBtn>
        )
      case "image":
        return (
          <TBtn key={key} label="Upload Image" onClick={onPickImage}>
            <ImagePlus className="size-3.5" />
          </TBtn>
        )
      case "table":
        return (
          <TablePicker
            key={key}
            onSelect={(rows, cols) =>
              editor
                .chain()
                .focus()
                .insertTable({ rows, cols, withHeaderRow: true })
                .run()
            }
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Insert Table"
                title="Insert Table"
                className="shrink-0"
              >
                <Table className="size-3.5" />
              </Button>
            }
          />
        )
      case "youtube":
        return (
          <Popover
            key={key}
            open={youtubeOpen}
            onOpenChange={(next) => {
              setYoutubeOpen(next)
              if (!next) setYoutubeError("")
            }}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Embed YouTube or Vimeo"
                title="Embed Video URL"
                className="shrink-0"
              >
                <Video className="size-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-2.5">
              <form onSubmit={handleInsertYoutube} className="space-y-2">
                <div className="text-xs font-medium">Embed YouTube / Vimeo</div>
                <Input
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value)
                    setYoutubeError("")
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="h-8 text-xs"
                />
                {youtubeError ? (
                  <p className="text-[11px] text-destructive">{youtubeError}</p>
                ) : null}
                <div className="flex justify-end gap-1.5">
                  <Button type="submit" size="xs">
                    Embed
                  </Button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
        )
      case "horizontalRule":
        return (
          <TBtn
            key={key}
            label="Divider Line"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="size-3.5" />
          </TBtn>
        )
      case "fontFamily":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Font Family"
                title="Font Family"
                className="shrink-0"
              >
                <Type className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {FONT_FAMILIES.map((f) => (
                <DropdownMenuItem
                  key={f.label}
                  onClick={() =>
                    f.value
                      ? editor.chain().focus().setFontFamily(f.value).run()
                      : editor.chain().focus().unsetFontFamily().run()
                  }
                >
                  {f.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "fontSize":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Font Size"
                title="Font Size"
                className="shrink-0"
              >
                <CaseSensitive className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {FONT_SIZES.map((sz) => (
                <DropdownMenuItem
                  key={sz}
                  onClick={() => editor.chain().focus().setFontSize(sz).run()}
                >
                  {sz}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => editor.chain().focus().unsetFontSize().run()}
              >
                Reset Size
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "lineHeight":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Line Height"
                title="Line Height"
                className="shrink-0"
              >
                <AlignJustify className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {LINE_HEIGHTS.map((lh) => (
                <DropdownMenuItem
                  key={lh}
                  onClick={() => editor.chain().focus().setLineHeight(lh).run()}
                >
                  {lh}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => editor.chain().focus().unsetLineHeight().run()}
              >
                Reset Line Height
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "subscript":
        return (
          <TBtn
            key={key}
            label="Subscript"
            active={editor.isActive("subscript")}
            onClick={() => editor.chain().focus().toggleSubscript().run()}
          >
            <SubscriptIcon className="size-3.5" />
          </TBtn>
        )
      case "superscript":
        return (
          <TBtn
            key={key}
            label="Superscript"
            active={editor.isActive("superscript")}
            onClick={() => editor.chain().focus().toggleSuperscript().run()}
          >
            <SuperscriptIcon className="size-3.5" />
          </TBtn>
        )
      case "indent":
        return (
          <React.Fragment key={key}>
            <TBtn
              label="Indent"
              onClick={() => editor.chain().focus().indent().run()}
            >
              <IndentIncrease className="size-3.5" />
            </TBtn>
            <TBtn
              label="Outdent"
              onClick={() => editor.chain().focus().outdent().run()}
            >
              <IndentDecrease className="size-3.5" />
            </TBtn>
          </React.Fragment>
        )
      case "textTransform":
        return (
          <DropdownMenu key={key}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Text Transform"
                title="Text Transform"
                className="shrink-0"
              >
                <CaseSensitive className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => transformSelectedText("upper")}>
                UPPERCASE
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => transformSelectedText("lower")}>
                lowercase
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => transformSelectedText("cap")}>
                Capitalize Words
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      case "clearFormat":
        return (
          <TBtn
            key={key}
            label="Clear Formatting"
            onClick={() =>
              editor.chain().focus().unsetAllMarks().clearNodes().run()
            }
          >
            <Eraser className="size-3.5" />
          </TBtn>
        )
      case "callout":
        return (
          <TBtn
            key={key}
            label="Callout Block"
            onClick={() => editor.chain().focus().setCallout("info").run()}
          >
            <Info className="size-3.5" />
          </TBtn>
        )
      case "details":
        return (
          <TBtn
            key={key}
            label="Collapsible Toggle"
            onClick={() => editor.chain().focus().insertDetailsBlock().run()}
          >
            <ChevronRightSquare className="size-3.5" />
          </TBtn>
        )
      case "math":
        return (
          <TBtn
            key={key}
            label="Math Formula (LaTeX)"
            onClick={() => editor.chain().focus().insertMath("E = mc^2").run()}
          >
            <Sigma className="size-3.5" />
          </TBtn>
        )
      case "date":
        return (
          <TBtn
            key={key}
            label="Insert Date Chip"
            onClick={() => editor.chain().focus().insertDateChip().run()}
          >
            <Calendar className="size-3.5" />
          </TBtn>
        )
      case "findReplace":
        return (
          <TBtn
            key={key}
            label="Find & Replace"
            shortcut="Ctrl+F"
            onClick={onOpenFindReplace}
          >
            <Search className="size-3.5" />
          </TBtn>
        )
      case "spellcheck":
        return (
          <TBtn
            key={key}
            label={`Spellcheck: ${spellCheck ? "On" : "Off"}`}
            active={spellCheck}
            onClick={onToggleSpellCheck}
          >
            <SpellCheck className="size-3.5" />
          </TBtn>
        )
      case "direction":
        return (
          <TBtn
            key={key}
            label={`Direction: ${dir.toUpperCase()}`}
            onClick={onToggleDir}
          >
            <Languages className="size-3.5" />
          </TBtn>
        )
      case "shortcuts":
        return (
          <TBtn key={key} label="Keyboard Shortcuts" onClick={onOpenShortcuts}>
            <Keyboard className="size-3.5" />
          </TBtn>
        )
      default:
        return null
    }
  }

  function renderOverflowTool(key: ToolbarItemKey): React.ReactNode {
    switch (key) {
      case "bold":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="size-3.5" />
            Bold
          </DropdownMenuItem>
        )
      case "italic":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="size-3.5" />
            Italic
          </DropdownMenuItem>
        )
      case "underline":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon className="size-3.5" />
            Underline
          </DropdownMenuItem>
        )
      case "strike":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough className="size-3.5" />
            Strikethrough
          </DropdownMenuItem>
        )
      case "code":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code className="size-3.5" />
            Inline Code
          </DropdownMenuItem>
        )
      case "bulletList":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="size-3.5" />
            Bullet List
          </DropdownMenuItem>
        )
      case "orderedList":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="size-3.5" />
            Ordered List
          </DropdownMenuItem>
        )
      case "link":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => {
              const url = window.prompt("Enter URL:")
              if (url) {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .setLink({ href: url })
                  .run()
              }
            }}
          >
            <Link2 className="size-3.5" />
            Insert Link
          </DropdownMenuItem>
        )
      case "emoji":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().insertContent("👍 ").run()}
          >
            <Smile className="size-3.5" />
            Insert Emoji
          </DropdownMenuItem>
        )
      case "mention":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().insertContent("@").run()}
          >
            <AtSign className="size-3.5" />
            Mention (@)
          </DropdownMenuItem>
        )
      case "attachment":
        return attachableFiles !== undefined && onToggleAttachFile ? (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Paperclip className="size-3.5" />
              Attach Task File
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-56 w-56 overflow-y-auto">
              {attachableFiles.length === 0 ? (
                <div className="px-2 py-2 text-xs text-muted-foreground">
                  No files attached to this task
                </div>
              ) : (
                attachableFiles.map((file) => {
                  const isSelected =
                    attachedFileIds?.includes(file.id) ?? false
                  return (
                    <DropdownMenuItem
                      key={file.id}
                      onClick={() => onToggleAttachFile(file)}
                    >
                      <Paperclip className="size-3.5 shrink-0" />
                      <span className="flex-1 truncate">{file.name}</span>
                      {isSelected ? (
                        <Check className="size-3.5 text-primary" />
                      ) : null}
                    </DropdownMenuItem>
                  )
                })
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : (
          <DropdownMenuItem key={key} onClick={onPickAttachment}>
            <Paperclip className="size-3.5" />
            Attach File
          </DropdownMenuItem>
        )
      case "undo":
        return (
          <DropdownMenuItem
            key={key}
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo className="size-3.5" />
            Undo
          </DropdownMenuItem>
        )
      case "redo":
        return (
          <DropdownMenuItem
            key={key}
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo className="size-3.5" />
            Redo
          </DropdownMenuItem>
        )
      case "heading":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Heading className="size-3.5" />
              Heading
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                onClick={() => editor.chain().focus().setParagraph().run()}
              >
                Paragraph
              </DropdownMenuItem>
              {([1, 2, 3, 4, 5, 6] as const).map((lvl) => (
                <DropdownMenuItem
                  key={lvl}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: lvl }).run()
                  }
                >
                  Heading {lvl}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "fontFamily":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Type className="size-3.5" />
              Font Family
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {FONT_FAMILIES.map((f) => (
                <DropdownMenuItem
                  key={f.label}
                  onClick={() =>
                    f.value
                      ? editor.chain().focus().setFontFamily(f.value).run()
                      : editor.chain().focus().unsetFontFamily().run()
                  }
                >
                  {f.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "fontSize":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Type className="size-3.5" />
              Font Size
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {FONT_SIZES.map((sz) => (
                <DropdownMenuItem
                  key={sz}
                  onClick={() => editor.chain().focus().setFontSize(sz).run()}
                >
                  {sz}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => editor.chain().focus().unsetFontSize().run()}
              >
                Reset Size
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "lineHeight":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <AlignJustify className="size-3.5" />
              Line Height
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {LINE_HEIGHTS.map((lh) => (
                <DropdownMenuItem
                  key={lh}
                  onClick={() => editor.chain().focus().setLineHeight(lh).run()}
                >
                  {lh}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => editor.chain().focus().unsetLineHeight().run()}
              >
                Reset Line Height
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "textColor":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Palette className="size-3.5" />
              Text Color
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {TEXT_COLOR_PRESETS.map((c) => (
                <DropdownMenuItem
                  key={c.label}
                  onClick={() =>
                    c.value
                      ? editor.chain().focus().setColor(c.value).run()
                      : editor.chain().focus().unsetColor().run()
                  }
                >
                  <span
                    className="size-3 rounded-full border border-border"
                    style={{ backgroundColor: c.value || "transparent" }}
                  />
                  {c.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "highlight":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Highlighter className="size-3.5" />
              Highlight
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {HIGHLIGHT_PRESETS.map((c) => (
                <DropdownMenuItem
                  key={c.label}
                  onClick={() =>
                    c.value
                      ? editor
                          .chain()
                          .focus()
                          .toggleHighlight({ color: c.value })
                          .run()
                      : editor.chain().focus().unsetHighlight().run()
                  }
                >
                  <span
                    className="size-3 rounded-full border border-border"
                    style={{ backgroundColor: c.value || "transparent" }}
                  />
                  {c.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "align":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <AlignLeft className="size-3.5" />
              Alignment
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("left").run()
                }
              >
                <AlignLeft className="size-3.5" />
                Align Left
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("center").run()
                }
              >
                <AlignCenter className="size-3.5" />
                Align Center
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("right").run()
                }
              >
                <AlignRight className="size-3.5" />
                Align Right
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("justify").run()
                }
              >
                <AlignJustify className="size-3.5" />
                Justify
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "taskList":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
          >
            <CheckSquare className="size-3.5" />
            Checklist
          </DropdownMenuItem>
        )
      case "blockquote":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="size-3.5" />
            Blockquote
          </DropdownMenuItem>
        )
      case "codeBlock":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <Code2 className="size-3.5" />
            Code Block
          </DropdownMenuItem>
        )
      case "image":
        return (
          <DropdownMenuItem key={key} onClick={onPickImage}>
            <ImagePlus className="size-3.5" />
            Upload Image
          </DropdownMenuItem>
        )
      case "table":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
          >
            <Table className="size-3.5" />
            Insert Table (3×3)
          </DropdownMenuItem>
        )
      case "youtube":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Video className="size-3.5" />
              Embed Video URL
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-72 p-2.5">
              <form onSubmit={handleInsertYoutube} className="space-y-2">
                <div className="text-xs font-medium">Embed YouTube / Vimeo</div>
                <Input
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value)
                    setYoutubeError("")
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="h-8 text-xs"
                />
                {youtubeError ? (
                  <p className="text-[11px] text-destructive">{youtubeError}</p>
                ) : null}
                <div className="flex justify-end gap-1.5">
                  <Button type="submit" size="xs">
                    Embed
                  </Button>
                </div>
              </form>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "horizontalRule":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <Minus className="size-3.5" />
            Divider Line
          </DropdownMenuItem>
        )
      case "subscript":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleSubscript().run()}
          >
            <SubscriptIcon className="size-3.5" />
            Subscript
          </DropdownMenuItem>
        )
      case "superscript":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().toggleSuperscript().run()}
          >
            <SuperscriptIcon className="size-3.5" />
            Superscript
          </DropdownMenuItem>
        )
      case "indent":
        return (
          <React.Fragment key={key}>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().indent().run()}
            >
              <IndentIncrease className="size-3.5" />
              Indent
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => editor.chain().focus().outdent().run()}
            >
              <IndentDecrease className="size-3.5" />
              Outdent
            </DropdownMenuItem>
          </React.Fragment>
        )
      case "textTransform":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <CaseSensitive className="size-3.5" />
              Text Transform
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => transformSelectedText("upper")}>
                UPPERCASE
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => transformSelectedText("lower")}>
                lowercase
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => transformSelectedText("cap")}>
                Capitalize Words
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "clearFormat":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() =>
              editor.chain().focus().unsetAllMarks().clearNodes().run()
            }
          >
            <Eraser className="size-3.5" />
            Clear Formatting
          </DropdownMenuItem>
        )
      case "callout":
        return (
          <DropdownMenuSub key={key}>
            <DropdownMenuSubTrigger>
              <Info className="size-3.5" />
              Callout Block
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                onClick={() => editor.chain().focus().setCallout("info").run()}
              >
                Info Callout
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setCallout("success").run()
                }
              >
                Success Callout
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setCallout("warning").run()
                }
              >
                Warning Callout
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setCallout("danger").run()
                }
              >
                Danger Callout
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      case "details":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().insertDetailsBlock().run()}
          >
            <ChevronRightSquare className="size-3.5" />
            Collapsible Toggle
          </DropdownMenuItem>
        )
      case "math":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().insertMath("E = mc^2").run()}
          >
            <Sigma className="size-3.5" />
            Math Formula (LaTeX)
          </DropdownMenuItem>
        )
      case "date":
        return (
          <DropdownMenuItem
            key={key}
            onClick={() => editor.chain().focus().insertDateChip().run()}
          >
            <Calendar className="size-3.5" />
            Insert Date Chip
          </DropdownMenuItem>
        )
      case "findReplace":
        return (
          <DropdownMenuItem key={key} onClick={onOpenFindReplace}>
            <Search className="size-3.5" />
            Find & Replace
          </DropdownMenuItem>
        )
      case "spellcheck":
        return (
          <DropdownMenuItem key={key} onClick={onToggleSpellCheck}>
            <SpellCheck className="size-3.5" />
            Spellcheck: {spellCheck ? "On" : "Off"}
          </DropdownMenuItem>
        )
      case "direction":
        return (
          <DropdownMenuItem key={key} onClick={onToggleDir}>
            <Languages className="size-3.5" />
            Direction: {dir.toUpperCase()}
          </DropdownMenuItem>
        )
      case "shortcuts":
        return (
          <DropdownMenuItem key={key} onClick={onOpenShortcuts}>
            <Keyboard className="size-3.5" />
            Keyboard Shortcuts
          </DropdownMenuItem>
        )
      default:
        return null
    }
  }

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Rich text formatting toolbar"
      onKeyDown={handleToolbarKeyDown}
      className={cn(
        "sticky top-0 z-10 flex flex-nowrap items-center gap-0.5 overflow-hidden border-b border-border bg-muted/35 px-2 py-1.5 backdrop-blur-xs",
        disabled && "pointer-events-none opacity-60"
      )}
    >
      <div className="flex min-w-0 flex-nowrap items-center gap-0.5">
        {inlineTools.map((key) => renderInlineTool(key))}
      </div>

      {has("mention") ||
      has("attachment") ||
      has("fullscreen") ||
      overflowTools.length > 0 ? (
        <div className="ml-auto flex shrink-0 items-center gap-0.5 pl-1">
          {has("mention") ? renderInlineTool("mention") : null}
          {has("attachment") ? renderInlineTool("attachment") : null}
          {has("fullscreen") ? (
            <TBtn
              label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              onClick={onToggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </TBtn>
          ) : null}

          {overflowTools.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="More formatting and tools"
                  title="More tools"
                  className="shrink-0"
                >
                  <MoreHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="max-h-80 w-56 overflow-y-auto"
              >
                {overflowTools.map((key) => renderOverflowTool(key))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
