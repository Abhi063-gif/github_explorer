import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Link as LinkIcon,
  Users,
  BookMarked,
  ExternalLink,
  AlertCircle,
  Star,
  Activity,
  GitCommit,
  GitPullRequest,
  Tag,
} from 'lucide-react';
import { githubAPI } from '../services/gitHubAPI';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { RepositoryCard } from '../components/repository/RepositoryCard';
import { formatNumber, formatDate, formatLanguageColor } from '../utils/formatters';
import { formatRelativeTime } from '../utils/dateHelpers';

const describeEvent = (ev) => {
  const repoName = ev.repo?.name || 'repository';
  switch (ev.type) {
    case 'PushEvent': {
      const commits = ev.payload?.commits?.length || ev.payload?.size || 1;
      return {
        label: `Pushed ${commits} ${commits === 1 ? 'commit' : 'commits'} to ${repoName}`,
        icon: GitCommit,
        color: 'text-emerald-500',
      };
    }
    case 'PullRequestEvent':
      return {
        label: `${ev.payload?.action || 'Updated'} pull request in ${repoName}`,
        icon: GitPullRequest,
        color: 'text-indigo-500',
      };
    case 'ReleaseEvent':
      return {
        label: `Published release ${ev.payload?.release?.tag_name || ''} in ${repoName}`,
        icon: Tag,
        color: 'text-amber-500',
      };
    case 'WatchEvent':
      return {
        label: `Starred ${repoName}`,
        icon: Star,
        color: 'text-amber-500',
      };
    case 'CreateEvent':
      return {
        label: `Created ${ev.payload?.ref_type || 'branch'} in ${repoName}`,
        icon: Activity,
        color: 'text-cyan-500',
      };
    default:
      return {
        label: `${ev.type.replace('Event', '')} on ${repoName}`,
        icon: Activity,
        color: 'text-slate-400',
      };
  }
};

export const UserProfile = () => {
  const { username } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [repos, setRepos] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const [userData, userRepos, userEvents] = await Promise.all([
          githubAPI.getUserProfile(username, { signal: controller.signal }),
          githubAPI.getUserRepos(username, { signal: controller.signal }),
          githubAPI.getUserEvents(username, { signal: controller.signal }).catch(() => []),
        ]);
        if (cancelled) return;
        setProfile(userData);
        setRepos(userRepos);
        setEvents(userEvents);
      } catch (err) {
        if (!cancelled && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(err.message || 'Could not load GitHub profile.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [username]);

  const dna = useMemo(() => {
    const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const counts = {};
    repos.forEach((r) => {
      if (r.language) counts[r.language] = (counts[r.language] || 0) + 1;
    });
    const entries = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const totalLangRepos = entries.reduce((sum, [, count]) => sum + count, 0);
    return {
      totalStars,
      languages: entries.map(([lang, count]) => ({
        lang,
        count,
        pct: totalLangRepos ? Math.round((count / totalLangRepos) * 100) : 0,
      })),
    };
  }, [repos]);

  if (loading) {
    return <LoadingSpinner size="lg" message={`Loading @${username}...`} />;
  }

  if (error || !profile) {
    return (
      <div className="surface-card p-10 text-center max-w-lg mx-auto my-8">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
          Profile unavailable
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          {error || 'User not found.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const websiteUrl =
    profile.blog && !profile.blog.startsWith('http')
      ? `https://${profile.blog}`
      : profile.blog;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <img
              src={profile.avatar_url}
              alt={profile.login}
              className="w-20 h-20 rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
            />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Explore
                </Link>
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {profile.type}
                </span>
              </div>

              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {profile.name || profile.login}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">@{profile.login}</p>

              {profile.bio && (
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl pt-1">
                  {profile.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
                {profile.company && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {profile.company}
                  </span>
                )}
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {profile.location}
                  </span>
                )}
                {websiteUrl && (
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    {profile.blog}
                  </a>
                )}
                <span>Joined {formatDate(profile.created_at)}</span>
              </div>
            </div>
          </div>

          <a
            href={profile.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500 self-start shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
            View on GitHub
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center gap-3">
            <BookMarked className="w-5 h-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Public Repos</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(profile.public_repos)}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center gap-3">
            <Star className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Stars (Top 30)</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(dna.totalStars)}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center gap-3">
            <Users className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Followers</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(profile.followers)}
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 flex items-center gap-3">
            <Users className="w-5 h-5 text-cyan-500 shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Following</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(profile.following)}
              </p>
            </div>
          </div>
        </div>

        {/* Language DNA */}
        {dna.languages.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Developer Language DNA
            </h3>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
              {dna.languages.map((item) => (
                <div
                  key={item.lang}
                  title={`${item.lang}: ${item.pct}%`}
                  style={{
                    width: `${item.pct}%`,
                    backgroundColor: formatLanguageColor(item.lang),
                  }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              {dna.languages.map((item) => (
                <span key={item.lang} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: formatLanguageColor(item.lang) }}
                  />
                  <span className="font-medium">{item.lang}</span>
                  <span className="text-slate-400">{item.pct}%</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Activity Feed + Repositories */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Top Public Repositories
          </h2>
          {repos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {repos.map((repo) => (
                <RepositoryCard
                  key={repo.id}
                  repository={repo}
                  onClick={(r) => navigate(`/repo/${r.owner.login}/${r.name}`)}
                />
              ))}
            </div>
          ) : (
            <div className="surface-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No public repositories found.
            </div>
          )}
        </section>

        <aside className="xl:col-span-4 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Recent Public Activity
          </h2>
          <div className="surface-card p-4 space-y-3">
            {events.length > 0 ? (
              events.slice(0, 12).map((ev) => {
                const info = describeEvent(ev);
                const Icon = info.icon;
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 pb-3 border-b last:border-b-0 last:pb-0 border-slate-100 dark:border-slate-800"
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${info.color}`} />
                    <div className="min-w-0">
                      <Link
                        to={`/repo/${ev.repo?.name}`}
                        className="text-xs font-medium text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 break-words"
                      >
                        {info.label}
                      </Link>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatRelativeTime(ev.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No recent public events available.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
