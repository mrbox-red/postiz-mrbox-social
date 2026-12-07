'use client';

import { FC, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import { TikTokDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/tiktok.dto';
import { useSettings } from '@gitroom/frontend/components/launches/helpers/use.values';
import { Select } from '@gitroom/react/form/select';
import { Checkbox } from '@gitroom/react/form/checkbox';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useIntegration } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { useCustomProviderFunction } from '@gitroom/frontend/components/launches/helpers/use.custom.provider.function';
import { Input } from '@gitroom/react/form/input';
import { TiktokPreview } from '@gitroom/frontend/components/new-launch/providers/tiktok/tiktok.preview';
import { TikTokMusicSelector } from '@gitroom/frontend/components/new-launch/providers/tiktok/tiktok.music';
import { TikTokLocationSelector } from '@gitroom/frontend/components/new-launch/providers/tiktok/tiktok.location';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';

// Wording that TikTok's Content Sharing Guidelines ("Required UX Implementation
// in Your App") prescribe word for word. It is shown in English in every
// language and must never go through the translations.
const TIKTOK_TEXT = {
  yourBrand: 'Your brand',
  brandedContent: 'Branded content',
  promotionalPhoto: "Your photo will be labeled as 'Promotional content'",
  promotionalVideo: "Your video will be labeled as 'Promotional content'",
  paidPhoto: "Your photo will be labeled as 'Paid partnership'",
  paidVideo: "Your video will be labeled as 'Paid partnership'",
  chooseOne:
    'You need to indicate if your content promotes yourself, a third party, or both.',
  brandedNotPrivate: 'Branded content visibility cannot be set to private.',
  byPosting: "By posting, you agree to TikTok's",
  brandedContentPolicy: 'Branded Content Policy',
  and: 'and',
  musicUsageConfirmation: 'Music Usage Confirmation',
};

// Latest creator info from TikTok (creator_info/query). The Content Sharing
// Guidelines require the post screen to be rendered from it on every open.
interface CreatorInfo {
  loaded: boolean;
  canPost: boolean;
  errorCode: string;
  nickname?: string;
  username?: string;
  avatar?: string;
  privacyLevelOptions?: string[];
  commentDisabled?: boolean;
  duetDisabled?: boolean;
  stitchDisabled?: boolean;
  maxVideoDurationSec?: number;
}

const WarningIcon: FC = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M22.201 17.6335L14.0026 3.39569C13.7977 3.04687 13.5052 2.75764 13.1541 2.55668C12.803 2.35572 12.4055 2.25 12.001 2.25C11.5965 2.25 11.199 2.35572 10.8479 2.55668C10.4968 2.75764 10.2043 3.04687 9.99944 3.39569L1.80101 17.6335C1.60388 17.9709 1.5 18.3546 1.5 18.7454C1.5 19.1361 1.60388 19.5199 1.80101 19.8572C2.00325 20.2082 2.29523 20.499 2.64697 20.6998C2.99871 20.9006 3.39755 21.0043 3.80257 21.0001H20.1994C20.6041 21.0039 21.0026 20.9001 21.354 20.6993C21.7054 20.4985 21.997 20.2079 22.1991 19.8572C22.3965 19.52 22.5007 19.1364 22.5011 18.7456C22.5014 18.3549 22.3978 17.9711 22.201 17.6335ZM11.251 9.75006C11.251 9.55115 11.33 9.36038 11.4707 9.21973C11.6113 9.07908 11.8021 9.00006 12.001 9.00006C12.1999 9.00006 12.3907 9.07908 12.5313 9.21973C12.672 9.36038 12.751 9.55115 12.751 9.75006V13.5001C12.751 13.699 12.672 13.8897 12.5313 14.0304C12.3907 14.171 12.1999 14.2501 12.001 14.2501C11.8021 14.2501 11.6113 14.171 11.4707 14.0304C11.33 13.8897 11.251 13.699 11.251 13.5001V9.75006ZM12.001 18.0001C11.7785 18.0001 11.561 17.9341 11.376 17.8105C11.191 17.6868 11.0468 17.5111 10.9616 17.3056C10.8765 17.1 10.8542 16.8738 10.8976 16.6556C10.941 16.4374 11.0482 16.2369 11.2055 16.0796C11.3628 15.9222 11.5633 15.8151 11.7815 15.7717C11.9998 15.7283 12.226 15.7505 12.4315 15.8357C12.6371 15.9208 12.8128 16.065 12.9364 16.25C13.06 16.4351 13.126 16.6526 13.126 16.8751C13.126 17.1734 13.0075 17.4596 12.7965 17.6706C12.5855 17.8815 12.2994 18.0001 12.001 18.0001Z"
      fill="currentColor"
    />
  </svg>
);

const Notice: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div
    className={clsx(
      'bg-tableBorder p-[10px] rounded-[10px] flex gap-[10px] items-start text-[13px] text-balance',
      className
    )}
  >
    <div className="shrink-0 mt-[2px]">
      <WarningIcon />
    </div>
    <div>{children}</div>
  </div>
);

// The shared Checkbox has no disabled state: lock it from the outside.
const Lock: FC<{ locked: boolean; children: ReactNode }> = ({
  locked,
  children,
}) => (
  <div className={clsx(locked && 'opacity-40 pointer-events-none')}>
    {children}
  </div>
);

// message set by TikTokDto when no privacy is chosen: shown in the language of the page
const PRIVACY_REQUIRED = 'Scegli chi può vedere questo post';

const hidden = 'invisible h-0 overflow-hidden';

// On / off switch (the guidelines ask for a toggle, off by default).
const Toggle: FC<{
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}> = ({ checked, label, onChange }) => (
  <div className="flex items-center gap-[12px]">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative shrink-0 w-[44px] h-[24px] rounded-full transition-colors outline-none border',
        checked
          ? 'bg-[#612BD3] border-[#612BD3]'
          : 'bg-newTableBorder border-newTableBorder'
      )}
    >
      <span
        className={clsx(
          'absolute top-[1px] start-[1px] w-[20px] h-[20px] rounded-full bg-white transition-transform',
          checked && 'translate-x-[20px] rtl:-translate-x-[20px]'
        )}
      />
    </button>
    <div className="cursor-pointer" onClick={() => onChange(!checked)}>
      {label}
    </div>
  </div>
);

// Dropdown with no preselected value. A native <select> cannot show a message
// when the pointer is over a disabled option, and the guidelines require one on
// "only me" while branded content is selected.
const Dropdown: FC<{
  label: string;
  placeholder: string;
  value?: string;
  error?: string;
  options: Array<{
    value: string;
    label: string;
    disabled?: boolean;
    hint?: string;
  }>;
  onChange: (value: string) => void;
}> = ({ label, placeholder, value, error, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState<string | undefined>();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) {
      setHint(undefined);
      return;
    }
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const selected = options.find((p) => p.value === value);
  return (
    <div className="flex flex-col gap-[6px]" ref={ref}>
      <div className="text-[14px]">{label}</div>
      <div className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="w-full h-[42px] bg-newBgColorInner px-[16px] outline-none border-newTableBorder border rounded-[8px] text-[14px] flex items-center justify-between text-start"
        >
          <span className={clsx(!selected && 'opacity-60')}>
            {selected ? selected.label : placeholder}
          </span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M2 4l4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {open && (
          <div
            role="listbox"
            className="absolute z-[50] top-[100%] mt-[4px] start-0 end-0 bg-newBgColorInner border border-newTableBorder rounded-[8px] py-[4px] text-[14px] shadow-lg"
          >
            {options.map((item) => (
              <div
                key={item.value}
                role="option"
                aria-selected={item.value === value}
                aria-disabled={!!item.disabled}
                onMouseEnter={() =>
                  setHint(item.disabled ? item.hint : undefined)
                }
                onMouseLeave={() => setHint(undefined)}
                onClick={() => {
                  if (item.disabled) {
                    return;
                  }
                  onChange(item.value);
                  setOpen(false);
                }}
                className={clsx(
                  'px-[16px] h-[36px] flex items-center',
                  item.disabled
                    ? 'opacity-40 cursor-not-allowed'
                    : 'cursor-pointer hover:bg-tableBorder',
                  item.value === value && 'font-[600]'
                )}
              >
                {item.label}
              </div>
            ))}
            {!!hint && (
              <div
                role="tooltip"
                className="mx-[8px] my-[4px] p-[10px] rounded-[8px] bg-tableBorder text-[13px] text-balance"
              >
                {hint}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="text-red-400 text-[12px]">{error || <>&nbsp;</>}</div>
    </div>
  );
};

const TikTokSettings: FC<{
  values?: any;
}> = (props) => {
  const { watch, register, setValue, formState } = useSettings();
  const setPublishBlocked = useLaunchStore((state) => state.setPublishBlocked);
  const { value, integration } = useIntegration();
  const customFunc = useCustomProviderFunction();
  const t = useT();

  // Music and location come from the Business API (v1.3) - the legacy Content
  // Posting API used by the "tiktok" identifier has no such fields.
  const isBusiness = integration?.identifier === 'tiktok-business';

  const isTitle = useMemo(() => {
    return value?.[0]?.image?.some((p) => (p?.path?.indexOf?.('mp4') ?? -1) === -1);
  }, [value]);

  const hasMedia = (value?.[0]?.image?.length ?? 0) > 0;
  const isVideo = hasMedia && !isTitle;
  const isPhoto = hasMedia && !!isTitle;
  const videoPath = isVideo ? value?.[0]?.image?.[0]?.path : undefined;
  const videoTitle = (value?.[0]?.content || '')
    .replace(/<\/p>\s*<p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();

  const disclose = watch('disclose');
  const autoAddMusic = watch('autoAddMusic');
  const brand_organic_toggle = watch('brand_organic_toggle');
  const brand_content_toggle = watch('brand_content_toggle');
  const privacy_level = watch('privacy_level');
  const comment = watch('comment');
  const duet = watch('duet');
  const stitch = watch('stitch');
  const content_posting_method = watch('content_posting_method');
  const isUploadMode = content_posting_method === 'UPLOAD';

  // TikTok ignores every setting except the title / content when the posting
  // method is UPLOAD, so we hide them rather than pretend they apply. The fields
  // stay mounted and registered: their values must survive the switch, and
  // TikTokDto still requires most of them at save time.
  const directPostOnly = clsx(isUploadMode && hidden);

  // --- latest creator info, loaded every time the post screen is rendered ---
  const [creator, setCreator] = useState<CreatorInfo | undefined>();
  useEffect(() => {
    if (isBusiness || !integration?.id) {
      return;
    }
    let cancelled = false;
    customFunc
      .get('creatorInfo')
      .then((data: CreatorInfo) => {
        if (!cancelled && data && typeof data === 'object') {
          setCreator(data);
        }
      })
      .catch(() => {
        /* the screen keeps working with the saved channel data */
      });
    return () => {
      cancelled = true;
    };
  }, [integration?.id, isBusiness]);

  // --- video duration, to compare with the maximum the account allows ---
  const [videoDuration, setVideoDuration] = useState<number | undefined>();
  useEffect(() => {
    setVideoDuration(undefined);
    if (!videoPath) {
      return;
    }
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration)) {
        setVideoDuration(video.duration);
      }
    };
    video.src = videoPath;
    return () => {
      video.onloadedmetadata = null;
      video.removeAttribute('src');
    };
  }, [videoPath]);

  const cannotPost = !isBusiness && !!creator && creator.canPost === false;
  const maxDuration = creator?.loaded ? creator.maxVideoDurationSec || 0 : 0;
  const videoTooLong =
    !!maxDuration && !!videoDuration && videoDuration > maxDuration;

  // A non-empty creator_check blocks the post (see TikTokDto).
  const creatorCheck = useMemo(() => {
    if (isUploadMode) {
      return '';
    }
    if (cannotPost) {
      return t(
        'tiktok_cannot_post_now',
        'This TikTok account cannot publish new posts right now. Please try again later.'
      );
    }
    if (videoTooLong) {
      return `${t(
        'tiktok_video_too_long',
        'This video is longer than the maximum duration this TikTok account can post'
      )} (${Math.round(videoDuration!)}s > ${maxDuration}s)`;
    }
    return '';
  }, [isUploadMode, cannotPost, videoTooLong, videoDuration, maxDuration, t]);

  useEffect(() => {
    setValue('creator_check', creatorCheck);
  }, [creatorCheck]);

  // --- privacy: only the options of this account, no default value ---
  const allPrivacyLevels = [
    {
      value: 'PUBLIC_TO_EVERYONE',
      label: t('public_to_everyone', 'Public to everyone'),
    },
    {
      value: 'MUTUAL_FOLLOW_FRIENDS',
      label: t('mutual_follow_friends', 'Mutual follow friends'),
    },
    {
      value: 'FOLLOWER_OF_CREATOR',
      label: t('follower_of_creator', 'Follower of creator'),
    },
    {
      value: 'SELF_ONLY',
      label: t('self_only', 'Self only'),
    },
  ];
  const accountPrivacy =
    creator?.loaded && creator.privacyLevelOptions?.length
      ? creator.privacyLevelOptions
      : undefined;
  const privacyLevel = accountPrivacy
    ? allPrivacyLevels.filter((p) => accountPrivacy.includes(p.value))
    : allPrivacyLevels;

  useEffect(() => {
    // a saved value this account no longer offers must be chosen again
    if (accountPrivacy && privacy_level && !accountPrivacy.includes(privacy_level)) {
      setValue('privacy_level', '');
    }
  }, [accountPrivacy?.join(','), privacy_level]);

  useEffect(() => {
    // branded content cannot be private
    if (brand_content_toggle && privacy_level === 'SELF_ONLY') {
      setValue('privacy_level', '');
    }
  }, [brand_content_toggle, privacy_level]);

  // --- interactions the account has turned off in TikTok stay off ---
  const commentLocked = !!creator?.loaded && !!creator.commentDisabled;
  const duetLocked = !!creator?.loaded && !!creator.duetDisabled;
  const stitchLocked = !!creator?.loaded && !!creator.stitchDisabled;
  useEffect(() => {
    if (commentLocked && comment) {
      setValue('comment', false);
    }
    if (duetLocked && duet) {
      setValue('duet', false);
    }
    if (stitchLocked && stitch) {
      setValue('stitch', false);
    }
  }, [commentLocked, duetLocked, stitchLocked, comment, duet, stitch]);

  // --- disclosure off means no commercial label at all ---
  useEffect(() => {
    if (!disclose && (brand_organic_toggle || brand_content_toggle)) {
      setValue('brand_organic_toggle', false);
      setValue('brand_content_toggle', false);
    }
  }, [disclose, brand_organic_toggle, brand_content_toggle]);

  // --- disclosure on with nothing selected: publishing is not allowed ---
  const disclosureIncomplete =
    !isUploadMode &&
    !!disclose &&
    !brand_organic_toggle &&
    !brand_content_toggle;
  const integrationId = integration?.id;
  useEffect(() => {
    if (!integrationId) {
      return;
    }
    setPublishBlocked(
      integrationId,
      disclosureIncomplete ? TIKTOK_TEXT.chooseOne : ''
    );
    return () => setPublishBlocked(integrationId, '');
  }, [integrationId, disclosureIncomplete]);

  const tiktokRestrictionNotice = useMemo(() => {
    if (!hasMedia || !isVideo) return null;
    // direct post: the title box below says where the title comes from
    if (!isUploadMode) {
      return null;
    }
    return t(
      'tiktok_restriction_upload_video_inbox',
      'Upload without posting: the video is sent to your TikTok inbox. Open the notification in the TikTok app to edit the caption and publish it.'
    );
  }, [hasMedia, isUploadMode, isVideo, t]);

  const contentPostingMethod = [
    {
      value: 'DIRECT_POST',
      label: t(
        'post_content_directly_to_tiktok',
        'Post content directly to TikTok'
      ),
    },
    {
      value: 'UPLOAD',
      label: t(
        'upload_content_to_tiktok_without_posting',
        'Upload content to TikTok without posting it'
      ),
    },
  ];
  const yesNo = [
    {
      value: 'yes',
      label: t('yes', 'Yes'),
    },
    {
      value: 'no',
      label: t('no', 'No'),
    },
  ];

  const creatorName = creator?.loaded
    ? creator.nickname || creator.username
    : integration?.name;
  const creatorAvatar =
    (creator?.loaded && creator.avatar) || integration?.picture;

  const commercialLabel = brand_content_toggle
    ? isPhoto
      ? TIKTOK_TEXT.paidPhoto
      : TIKTOK_TEXT.paidVideo
    : brand_organic_toggle
    ? isPhoto
      ? TIKTOK_TEXT.promotionalPhoto
      : TIKTOK_TEXT.promotionalVideo
    : '';

  return (
    <div className="flex flex-col">
      {/*<CheckTikTokValidity picture={props?.values?.[0]?.image?.[0]?.path} />*/}
      <div className="flex items-center gap-[10px] mb-[18px] text-[14px]">
        {!!creatorAvatar && (
          <img
            src={creatorAvatar}
            alt=""
            className="w-[32px] h-[32px] rounded-full object-cover"
          />
        )}
        <div>
          {t('tiktok_posting_as', 'Posting to TikTok account:')}{' '}
          <strong>{creatorName}</strong>
          {!!creator?.loaded &&
            !!creator.username &&
            creator.username !== creatorName && <> (@{creator.username})</>}
        </div>
      </div>
      {!!creatorCheck && (
        <Notice className="mb-[18px] text-red-500">{creatorCheck}</Notice>
      )}
      {tiktokRestrictionNotice && (
        <Notice className="mb-[18px]">{tiktokRestrictionNotice}</Notice>
      )}
      {isTitle && <Input label="Title" {...register('title')} maxLength={89} />}
      {/* For a video TikTok has no separate title: the text of the post is the
          title. Shown here under its own label, as the guidelines list it. */}
      {isVideo && !isUploadMode && (
        <div className="mb-[18px]">
          <div className="text-[14px] mb-[6px]">Title</div>
          <div className="min-h-[42px] px-[14px] py-[10px] rounded-[8px] border border-newTableBorder text-[14px] whitespace-pre-wrap break-words">
            {videoTitle || (
              <span className="opacity-50">
                {t('tiktok_video_title_empty', 'Write the text of the post')}
              </span>
            )}
          </div>
          <div className="text-[13px] mt-[6px]">
            {t(
              'tiktok_video_title_hint',
              'The text of your post is the title of the video on TikTok. You can edit it in the post text.'
            )}
          </div>
        </div>
      )}
      <div className={directPostOnly}>
        <Dropdown
          label={t('label_who_can_see_this_post', 'Who can see this post?')}
          placeholder={t('select', 'Select')}
          value={privacy_level}
          error={
            formState.errors?.privacy_level?.message === PRIVACY_REQUIRED
              ? t('tiktok_privacy_required', 'Select who can see this post')
              : (formState.errors?.privacy_level?.message as string)
          }
          options={privacyLevel.map((item) => ({
            ...item,
            disabled: item.value === 'SELF_ONLY' && !!brand_content_toggle,
            hint: TIKTOK_TEXT.brandedNotPrivate,
          }))}
          onChange={(value) =>
            setValue('privacy_level', value, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
        />
        {!!brand_content_toggle && (
          <div
            className={clsx(
              'text-[13px] mb-[14px]',
              // the line above holds the validation message when there is one
              formState.errors?.privacy_level ? 'mt-[2px]' : '-mt-[14px]'
            )}
          >
            {TIKTOK_TEXT.brandedNotPrivate}
          </div>
        )}
      </div>
      <div className="text-[14px] mt-[10px] mb-[18px] text-balance">
        {t(
          'choose_upload_without_posting_description',
          `Choose upload without posting if you want to review and edit your content within TikTok's app before publishing.
        This gives you access to TikTok's built-in editing tools and lets you make final adjustments before posting. The additional settings are only available when posting directly to TikTok.`
        )}
      </div>
      <Select
        label={t('label_content_posting_method', 'Content posting method')}
        {...register('content_posting_method', {
          value: 'DIRECT_POST',
        })}
      >
        <option value="">{t('select', 'Select')}</option>
        {contentPostingMethod.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </Select>
      {isUploadMode && (
        <div className="-mt-[23px] mb-[23px] text-red-600">
          {t(
            'tiktok_upload_inbox_notice',
            'After sending, you will find a notification about your post in your TikTok inbox (not in the content studio).'
          )}
        </div>
      )}
      <div className={clsx('flex flex-col', directPostOnly)}>
        <Select
          label={
            isBusiness
              ? t('label_add_random_music', 'Add random music')
              : t('label_auto_add_music', 'Auto add music')
          }
          disabled={isUploadMode}
          {...register('autoAddMusic', {
            value: 'no',
          })}
        >
          <option value="">{t('select', 'Select')}</option>
          {yesNo.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
        <div className="text-[14px] mt-[10px] mb-[24px] text-balance">
          {isBusiness
            ? t(
                'tiktok_random_music_only_for_photos',
                'This feature is available only for photos, it adds a random trending track from TikTok\'s commercial music library.'
              )
            : t(
                'this_feature_available_only_for_photos',
                'This feature available only for photos, it will add a default music that\n        you can change later.'
              )}
        </div>
        {isBusiness && (
          <div className="flex flex-col gap-[18px] mb-[24px]">
            {/* Random music replaces a manual choice for photos, so the
                selector is hidden (but stays registered) while it's on. */}
            <div className={clsx(!isVideo && autoAddMusic === 'yes' && hidden)}>
              <TikTokMusicSelector
                label={t('tiktok_music_label', 'Music')}
                showVolumes={isVideo}
                {...register('music')}
              />
            </div>
            <TikTokLocationSelector
              label={t('tiktok_location_label', 'Location')}
              {...register('location')}
            />
          </div>
        )}
        <hr className="mb-[15px] border-tableBorder" />
        <div className="text-[14px] mb-[10px]">
          {t('tiktok_interactions', 'Allow users to')}
        </div>
        <div className="flex flex-wrap gap-x-[40px] gap-y-[14px]">
          <Lock locked={commentLocked}>
            <Checkbox
              label={t('label_comments', 'Allow Comments')}
              variant="hollow"
              {...register('comment', {
                value: false,
              })}
            />
          </Lock>
          {/* Duet / Stitch / AI label exist for videos only: hidden for photo
              posts, still registered because TikTokDto requires the booleans. */}
          <div className={clsx(isPhoto && hidden)}>
            <Lock locked={duetLocked}>
              <Checkbox
                variant="hollow"
                label={t('label_duet', 'Allow Duet')}
                {...register('duet', {
                  value: false,
                })}
              />
            </Lock>
          </div>
          <div className={clsx(isPhoto && hidden)}>
            <Lock locked={stitchLocked}>
              <Checkbox
                label={t('label_stitch', 'Allow Stitch')}
                variant="hollow"
                {...register('stitch', {
                  value: false,
                })}
              />
            </Lock>
          </div>
        </div>
        {(commentLocked || (!isPhoto && (duetLocked || stitchLocked))) && (
          <div className="text-[13px] mt-[10px]">
            {t(
              'tiktok_interactions_disabled_by_account',
              'Greyed out options are turned off in the settings of this TikTok account.'
            )}
          </div>
        )}
        <div className={clsx(isPhoto ? hidden : 'mt-[20px]')}>
          <Checkbox
            label={t('video_made_with_ai', 'Video made with AI')}
            variant="hollow"
            {...register('video_made_with_ai', {
              value: false,
            })}
          />
        </div>
        <hr className="my-[15px] mb-[25px] border-tableBorder" />
        <div className="flex flex-col gap-[20px]">
          <Toggle
            checked={!!disclose}
            label={t('label_disclose_video_content', 'Disclose Video Content')}
            onChange={(checked) =>
              setValue('disclose', checked, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          />
          <div className="text-[14px] text-balance">
            {t(
              'turn_on_to_disclose_video_promotes',
              'Turn on to disclose that this video promotes goods or services in\n          exchange for something of value. You video could promote yourself, a\n          third party, or both.'
            )}
          </div>
        </div>
        <div className={clsx(!disclose && hidden, 'mt-[20px]')}>
          <Checkbox
            variant="hollow"
            label={TIKTOK_TEXT.yourBrand}
            {...register('brand_organic_toggle', {
              value: false,
            })}
          />
          <div className="text-balance my-[10px] text-[14px]">
            {t(
              'you_are_promoting_yourself',
              'You are promoting yourself or your own brand.'
            )}
          </div>
          <Checkbox
            variant="hollow"
            label={TIKTOK_TEXT.brandedContent}
            {...register('brand_content_toggle', {
              value: false,
            })}
          />
          <div className="text-balance my-[10px] text-[14px]">
            {t(
              'you_are_promoting_another_brand',
              'You are promoting another brand or a third party.'
            )}
          </div>
          {!!disclose &&
            (commercialLabel ? (
              <Notice className="mt-[10px]">
                {commercialLabel}
                <br />
                {t(
                  'this_cannot_be_changed_once_posted',
                  'This cannot be changed once your video is posted.'
                )}
              </Notice>
            ) : (
              <Notice className="mt-[10px] text-red-500">
                {TIKTOK_TEXT.chooseOne}
              </Notice>
            ))}
        </div>
        <hr className="my-[20px] border-tableBorder" />
        <div className="text-[14px] text-balance">
          {TIKTOK_TEXT.byPosting}{' '}
          {!!brand_content_toggle && (
            <>
              <a
                target="_blank"
                className="text-[#B69DEC] hover:underline"
                href="https://www.tiktok.com/legal/page/global/bc-policy/en"
              >
                {TIKTOK_TEXT.brandedContentPolicy}
              </a>{' '}
              {TIKTOK_TEXT.and}{' '}
            </>
          )}
          <a
            target="_blank"
            className="text-[#B69DEC] hover:underline"
            href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
          >
            {TIKTOK_TEXT.musicUsageConfirmation}
          </a>
          .
        </div>
        <div className="text-[13px] mt-[10px] text-balance opacity-80">
          {t(
            'tiktok_processing_notice',
            'After publishing, it may take a few minutes for your content to be processed and become visible on your TikTok profile.'
          )}
        </div>
      </div>
    </div>
  );
};
export default withProvider({
  postComment: PostComment.COMMENT,
  minimumCharacters: [],
  SettingsComponent: TikTokSettings,
  comments: false,
  CustomPreviewComponent: TiktokPreview,
  dto: TikTokDto,
  maximumCharacters: 2000,
});
