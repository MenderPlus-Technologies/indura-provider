'use client';

import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import { useCreateForumPostMutation, useUpdateForumPostMutation } from '@/app/store/apiSlice';

export const FORUM_CATEGORIES = ['General', 'Savings', 'Wellness', 'Experiences'] as const;

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

export interface EditableForumPost {
  id: string;
  title: string;
  content: string;
  category: string;
}

interface ForumPostDrawerProps {
  open: boolean;
  mode: 'create' | 'edit';
  post?: EditableForumPost | null;
  onOpenChange: (open: boolean) => void;
}

const forumErrorMessage = (error: unknown, fallback: string) => {
  const data = (error as { data?: { message?: string; error?: string | { message?: string } } })?.data;
  if (!data) return fallback;
  if (data.error && typeof data.error === 'object' && data.error.message) return data.error.message;
  if (typeof data.message === 'string' && data.message) return data.message;
  if (typeof data.error === 'string' && data.error) return data.error;
  return fallback;
};

export const ForumPostDrawer = ({ open, mode, post, onOpenChange }: ForumPostDrawerProps) => {
  const { showToast } = useToast();
  const [createPost, { isLoading: isCreating }] = useCreateForumPostMutation();
  const [updatePost, { isLoading: isUpdating }] = useUpdateForumPostMutation();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>(FORUM_CATEGORIES[0]);
  const [images, setImages] = useState<File[]>([]);
  const isSaving = isCreating || isUpdating;

  useEffect(() => {
    if (!open) return;
    setTitle(post?.title ?? '');
    setContent(post?.content ?? '');
    setCategory(FORUM_CATEGORIES.includes(post?.category as (typeof FORUM_CATEGORIES)[number]) ? post!.category : FORUM_CATEGORIES[0]);
    setImages([]);
  }, [open, post]);

  const handleFiles = (fileList: FileList | null) => {
    const next = Array.from(fileList ?? []);
    const accepted: File[] = [];
    for (const file of next) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        showToast(`${file.name} must be a JPEG, PNG, GIF, or WebP image`, 'error');
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast(`${file.name} is larger than 5MB`, 'error');
        continue;
      }
      accepted.push(file);
    }
    setImages((current) => [...current, ...accepted].slice(0, MAX_IMAGES));
  };

  const handleSubmit = async () => {
    const nextTitle = title.trim();
    const nextContent = content.trim();
    if (!nextTitle || !nextContent || !category) {
      showToast('Title, content, and category are required', 'error');
      return;
    }

    try {
      if (mode === 'edit' && post?.id) {
        const response = await updatePost({
          id: post.id,
          title: nextTitle,
          content: nextContent,
          category,
        }).unwrap();
        showToast(response.message || 'Post updated successfully', 'success');
      } else {
        const response = await createPost({
          title: nextTitle,
          content: nextContent,
          category,
          images,
        }).unwrap();
        showToast(response.message || 'Post created successfully', 'success');
      }
      onOpenChange(false);
    } catch (error) {
      showToast(
        forumErrorMessage(error, mode === 'edit' ? 'Failed to update post' : 'Failed to create post'),
        'error'
      );
    }
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <SheetContent className="w-full max-w-xl p-0">
        <SheetHeader>
          <div className="min-w-0">
            <SheetTitle>{mode === 'edit' ? 'Edit post' : 'New post'}</SheetTitle>
            <SheetDescription>
              {mode === 'edit' ? 'Update a post you created.' : 'Publish a post to the forum.'}
            </SheetDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="h-8 w-8 shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </Button>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="space-y-2">
            <Label htmlFor="forum-title">Title</Label>
            <Input
              id="forum-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Updated wellness discussion"
              disabled={isSaving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="forum-category">Category</Label>
            <Select value={category} onValueChange={setCategory} disabled={isSaving}>
              <SelectTrigger id="forum-category" className="w-full">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {FORUM_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="forum-content">Content</Label>
            <Textarea
              id="forum-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="What daily routines have helped you manage your health consistently?"
              rows={6}
              disabled={isSaving}
            />
          </div>

          {mode === 'create' && (
            <div className="space-y-2">
              <Label htmlFor="forum-images">Images</Label>
              <Input
                id="forum-images"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                multiple
                disabled={isSaving || images.length >= MAX_IMAGES}
                onChange={(event) => {
                  handleFiles(event.target.files);
                  event.target.value = '';
                }}
              />
              <p className="text-xs text-slate-500">Up to 5 images, 5MB each. JPEG, PNG, GIF, or WebP.</p>
              {images.length > 0 && (
                <ul className="space-y-1">
                  {images.map((file) => (
                    <li key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-slate-700 dark:text-slate-200">{file.name}</span>
                      <button
                        type="button"
                        className="shrink-0 text-xs text-rose-600"
                        onClick={() => setImages((current) => current.filter((item) => item !== file))}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving} className="cursor-pointer">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSaving}
            className="cursor-pointer bg-[#009688] text-white hover:bg-[#008577]"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : mode === 'edit' ? (
              'Save changes'
            ) : (
              'Publish'
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
