import { useState, useRef, useEffect } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { useDebounce } from './useDebounce'
import { Github, Star, GitFork, AlertCircle, MapPin, Link as LinkIcon, Loader2 } from 'lucide-react'

// --- SKELETON COMPONENT ---
const RepoSkeleton = () => (
  <div className="repo-card">
    <div style={{ width: '100%' }}>
      <div className="skeleton skeleton-title"></div>
      <div className="skeleton skeleton-desc"></div>
      <div className="skeleton skeleton-desc-short"></div>
    </div>
    <div className="skeleton skeleton-footer"></div>
  </div>
);

// --- API FUNCTIONS ---
const fetchRepos = async (org, sort, page) => {
  const { data } = await axios.get(
    `https://api.github.com/orgs/${org}/repos?per_page=12&sort=${sort}&page=${page}`
  );
  return data;
};

const fetchOrgDetails = async (org) => {
  const { data } = await axios.get(`https://api.github.com/orgs/${org}`);
  return data;
};

function App() {
  // --- 1. PERSISTENCE: Lazy Initialization ---
  // Check localStorage first. If nothing is there, fallback to default.
  const [search, setSearch] = useState(() => {
    return localStorage.getItem("github_search") || "netflix";
  });

  const [sortType, setSortType] = useState(() => {
    return localStorage.getItem("github_sort") || "stars";
  });
  
  // --- 2. PERSISTENCE: Save on Change ---
  // Whenever 'search' changes, save it.
  useEffect(() => {
    localStorage.setItem("github_search", search);
  }, [search]);

  // Whenever 'sortType' changes, save it.
  useEffect(() => {
    localStorage.setItem("github_sort", sortType);
  }, [sortType]);

  // Standard Debounce
  const debouncedSearch = useDebounce(search, 500);

  // --- QUERY LOGIC ---
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading, 
    isError
  } = useInfiniteQuery({
    queryKey: ['repos', debouncedSearch, sortType],
    queryFn: ({ pageParam = 1 }) => fetchRepos(debouncedSearch, sortType, pageParam),
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.length === 12 ? allPages.length + 1 : undefined;
    },
    enabled: !!debouncedSearch,
    staleTime: 1000 * 60 * 5, 
    retry: false,
  });

  const { data: orgData } = useQuery({
    queryKey: ['org', debouncedSearch],
    queryFn: () => fetchOrgDetails(debouncedSearch),
    enabled: !!debouncedSearch && !isError,
    retry: false,
  });

  // --- INFINITE SCROLL WATCHER ---
  const observerRef = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 1.0 }
    );

    if (observerRef.current) observer.observe(observerRef.current);

    return () => observer.disconnect();
  }, [hasNextPage, fetchNextPage]);

  return (
    <div>
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-brand">
          <Github color="white" fill="white" />
          <span>GitHub Dashboard</span>
        </div>
        <div className="search-container">
          <input 
            className="search-input"
            type="text" 
            placeholder="Search organization..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </nav>

      <div className="main-container">
        
        {/* SIDEBAR */}
        <aside className="sidebar">
          {orgData && (
            <div className="profile-card">
              <img src={orgData.avatar_url} alt="Logo" className="profile-avatar" />
              <h2 style={{margin: '10px 0', fontSize: '20px'}}>{orgData.name || orgData.login}</h2>
              <p style={{fontSize: '14px', color: '#666'}}>{orgData.login}</p>
              
              <div style={{textAlign: 'left', marginTop: '15px', fontSize: '13px', color: '#555', display: 'flex', flexDirection: 'column', gap: '8px'}}>
                {orgData.location && (
                  <span style={{display: 'flex', gap: '8px'}}><MapPin size={14}/> {orgData.location}</span>
                )}
                {orgData.blog && (
                  <span style={{display: 'flex', gap: '8px'}}><LinkIcon size={14}/> 
                    <a href={orgData.blog} target="_blank" rel="noreferrer" style={{color: '#0366d6', textDecoration: 'none'}}>Website</a>
                  </span>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT */}
        <main>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ margin: 0 }}>
              {isLoading ? "Searching..." : "Popular Repositories"}
            </h3>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14px', color: '#586069' }}>Sort by:</span>
              <select 
                value={sortType}
                onChange={(e) => setSortType(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #e1e4e8',
                  backgroundColor: '#fafbfc',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                <option value="stars">Stars</option>
                <option value="forks">Forks</option>
                <option value="updated">Recency</option>
              </select>
            </div>
          </div>

          {isError && (
            <div style={{ marginTop: '20px', color: 'red' }}>
              <AlertCircle size={18} style={{display:'inline'}}/> Organization not found.
            </div>
          )}

          {isLoading ? (
            <div className="repo-grid">
              {[...Array(9)].map((_, index) => <RepoSkeleton key={index} />)}
            </div>
          ) : (
            <>
              <div className="repo-grid">
                {data?.pages.map((page) => (
                  page.map((repo) => (
                    <div key={repo.id} className="repo-card">
                      <div>
                        <a href={repo.html_url} target="_blank" rel="noreferrer" className="repo-name">
                          {repo.name}
                        </a>
                        <p className="repo-desc">
                          {repo.description ? repo.description.slice(0, 80) + "..." : "No description available."}
                        </p>
                      </div>
                      <div className="repo-stats">
                        <div className="stat-item">
                          <span style={{width: '10px', height: '10px', borderRadius: '50%', background: 'orange', display: 'inline-block'}}></span>
                          {repo.language || "N/A"}
                        </div>
                        <div className="stat-item"><Star size={14} /> {repo.stargazers_count}</div>
                        <div className="stat-item"><GitFork size={14} /> {repo.forks_count}</div>
                      </div>
                    </div>
                  ))
                ))}
                
                {isFetchingNextPage && (
                   <>
                     <RepoSkeleton />
                     <RepoSkeleton />
                     <RepoSkeleton />
                   </>
                )}
              </div>

              <div ref={observerRef} style={{ height: '20px', margin: '20px 0' }}></div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default App