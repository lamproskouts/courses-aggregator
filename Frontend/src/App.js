import React, { useState, useEffect } from 'react';
import { 
  BookOpen, BarChart3, ExternalLink, ChevronLeft, PieChart 
} from 'lucide-react';


export default function App() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [view, setView] = useState('list');
  const [selectedCourse, setSelectedCourse] = useState(null);

 
  const [searchTerm, setSearchTerm] = useState("");
  const [filterLevel, setFilterLevel] = useState("All");
  const [filterLang, setFilterLang] = useState("All");
  const [filterSource, setFilterSource] = useState("All");

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:5000/api/courses');
        if (!response.ok) throw new Error('Σφάλμα σύνδεσης με το API');
        const data = await response.json();
        setCourses(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const uniqueLanguages = ["All", ...new Set(courses.map(c => c.language))].filter(Boolean);
  const uniqueSources = ["All", ...new Set(courses.map(c => c.source?.repository_name))].filter(Boolean);

  const getRecommendedCourses = (recIds) => {
    if (!recIds || !Array.isArray(recIds)) return [];
    return courses.filter(c => recIds.includes(c._id));
  };

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          course.keywords_category?.some(k => k.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = filterLevel === "All" || course.level === filterLevel;
    const matchesLang = filterLang === "All" || course.language === filterLang;
    const matchesSource = filterSource === "All" || course.source?.repository_name === filterSource;
    
    return matchesSearch && matchesLevel && matchesLang && matchesSource;
  });

  const getStats = (key) => {
    const counts = {};
    courses.forEach(c => {
      const val = key === 'source' ? c.source?.repository_name : c[key];
      counts[val] = (counts[val] || 0) + 1;
    });
    return Object.entries(counts);
  };

  const openDetails = (course) => {
    setSelectedCourse(course);
    setView('details');
    window.scrollTo(0, 0);
  };

  const goHome = () => {
    setView('list');
    setSelectedCourse(null);
  };

  return (
    <div style={styles.appWrapper}>
      <style>{`
        .course-card { background: white; border: 3px solid black; padding: 20px; margin-bottom: 20px; box-shadow: 6px 6px 0px #bbb; }
        .btn-classic { background: #008000; color: white; border: 2px solid black; padding: 8px 15px; font-weight: bold; cursor: pointer; text-decoration: none; display: inline-block; }
        .btn-classic:hover { background: #006400; }
        .btn-nav { background: #fff; border: 2px solid black; padding: 10px 20px; font-weight: bold; cursor: pointer; margin: 0 5px; }
        .btn-nav.active { background: #ffff00; }
        .filter-select { padding: 8px; border: 2px solid black; background: white; font-weight: bold; width: 100%; margin-bottom: 10px; cursor: pointer; }
        .analytics-box { background: white; border: 2px solid black; padding: 20px; flex: 1; min-width: 250px; }
        .stat-bar { height: 20px; background: #0000ff; margin-top: 5px; }
      `}</style>

      <header style={styles.header}>
        <h1 style={{ fontSize: '38px', margin: 0 }}>CEID Course Aggregator</h1>
        <p style={{ marginTop: '10px', fontSize: '18px', opacity: 0.9 }}>Οριζόντιο Repository Ανοικτών Μαθημάτων</p>
        
        <div style={{ marginTop: '20px' }}>
          <button className={`btn-nav ${view === 'list' ? 'active' : ''}`} onClick={goHome}>
            <BookOpen size={16} style={{marginRight: '5px'}} /> Μαθήματα
          </button>
          <button className={`btn-nav ${view === 'analytics' ? 'active' : ''}`} onClick={() => setView('analytics')}>
            <BarChart3 size={16} style={{marginRight: '5px'}} /> Analytics
          </button>
        </div>
      </header>

      <main style={styles.container}>
        {view === 'list' && (
          <div style={styles.flexLayout}>
            <aside style={styles.sidebar}>
              <div style={styles.sectionHeader}>ΑΝΑΖΗΤΗΣΗ</div>
              <input 
                type="text" 
                placeholder="Αναζήτηση..." 
                style={{ width: '100%', padding: '12px', border: '2px solid black', marginBottom: '20px', outline: 'none' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <div style={styles.sectionHeader}>ΦΙΛΤΡΑ</div>
              
              <label>Επίπεδο:</label>
              <select className="filter-select" value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                <option value="All">Όλα τα Επίπεδα</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>

              <label>Γλώσσα:</label>
              <select className="filter-select" value={filterLang} onChange={(e) => setFilterLang(e.target.value)}>
                {uniqueLanguages.map(lang => (
                  <option key={lang} value={lang}>
                    {lang === "All" ? "Όλες οι Γλώσσες" : lang}
                  </option>
                ))}
              </select>

              <label>Πηγή:</label>
              <select className="filter-select" value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
                {uniqueSources.map(src => (
                  <option key={src} value={src}>
                    {src === "All" ? "Όλες οι Πηγές" : src}
                  </option>
                ))}
              </select>
            </aside>

            <section style={{ flex: 1 }}>
              <div style={{ padding: '10px', background: 'white', border: '2px solid black', marginBottom: '20px', fontWeight: 'bold' }}>
                {loading ? "Φόρτωση..." : `Αποτελέσματα: ${filteredCourses.length}`}
              </div>

              {filteredCourses.map(course => (
                <div key={course._id} className="course-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <small style={{ fontWeight: 'bold', color: '#666' }}>ΠΗΓΗ: {course.source?.repository_name}</small>
                    <div style={{ display: 'flex', gap: '5px' }}>
                        <span style={{ background: '#e0f2fe', padding: '2px 8px', border: '1px solid black', fontSize: '11px' }}>{course.level}</span>
                        <span style={{ background: '#f0fdf4', padding: '2px 8px', border: '1px solid black', fontSize: '11px' }}>{course.language}</span>
                    </div>
                  </div>
                  <h2 style={{ color: '#0000ff', margin: '10px 0' }}>{course.title}</h2>
                  <p style={{ fontSize: '14px' }}>{course.short_description?.substring(0, 180)}...</p>
                  
                  <div style={{ marginTop: '15px', textAlign: 'right' }}>
                    <button className="btn-classic" onClick={() => openDetails(course)}>View Details</button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {view === 'details' && selectedCourse && (
          <div style={{ background: 'white', border: '3px solid black', padding: '30px' }}>
            <button className="btn-nav" onClick={goHome} style={{ marginBottom: '20px' }}>
              <ChevronLeft size={16} /> Πίσω
            </button>
            
            <h1 style={{ color: '#0000ff', borderBottom: '3px solid black', paddingBottom: '10px' }}>{selectedCourse.title}</h1>

            <div style={{ display: 'flex', gap: '20px', margin: '20px 0' }}>
               <div style={styles.detailBadge}><b>Πηγή:</b> {selectedCourse.source?.repository_name}</div>
               <div style={styles.detailBadge}><b>Επίπεδο:</b> {selectedCourse.level}</div>
               <div style={styles.detailBadge}><b>Γλώσσα:</b> {selectedCourse.language}</div>
            </div>

            <p style={{ fontSize: '16px', lineHeight: '1.6' }}>{selectedCourse.short_description}</p>
            
            <div style={{ marginTop: '30px' }}>
                <a href={selectedCourse.access_link} target="_blank" rel="noreferrer" className="btn-classic">
                    Μετάβαση στο Repository <ExternalLink size={18} />
                </a>
            </div>

            <div style={{ marginTop: '50px', borderTop: '4px solid #000', paddingTop: '20px' }}>
                <h2 style={{ marginBottom: '20px' }}>Σχετικά Μαθήματα</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                    {selectedCourse.recommendations && selectedCourse.recommendations.length > 0 ? (
                        getRecommendedCourses(selectedCourse.recommendations).map(rec => (
                            <div key={rec._id} className="course-card" style={{ boxShadow: '4px 4px 0px #ddd' }}>
                                <h4 style={{ color: '#0000ff', margin: '0 0 10px 0' }}>{rec.title}</h4>
                                <button className="btn-classic" style={{ fontSize: '11px' }} onClick={() => openDetails(rec)}>Δες το</button>
                            </div>
                        ))
                    ) : (
                        <p>Δεν υπάρχουν διαθέσιμες συστάσεις.</p>
                    )}
                </div>
            </div>
          </div>
        )}

        {view === 'analytics' && (
          <div>
            <h1 style={{ textAlign: 'center', marginBottom: '40px' }}><PieChart size={32} /> Analytics</h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
               <div className="analytics-box">
                  <h3>Κατανομή ανά Πηγή</h3>
                  {getStats('source').map(([name, count]) => (
                    <div key={name} style={{ marginBottom: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{name}</span><b>{count}</b></div>
                        <div className="stat-bar" style={{ width: `${(count/courses.length)*100}%` }}></div>
                    </div>
                  ))}
               </div>
               
               <div className="analytics-box">
                  <h3>Κατανομή ανά Γλώσσα</h3>
                  {getStats('language').map(([name, count]) => (
                    <div key={name} style={{ marginBottom: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{name}</span><b>{count}</b></div>
                        <div className="stat-bar" style={{ width: `${(count/courses.length)*100}%`, background: '#ff8c00' }}></div>
                    </div>
                  ))}
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  appWrapper: { backgroundColor: '#e5e5e5', minHeight: '100vh', display: 'flex', flexDirection: 'column' },
  header: { backgroundColor: '#0000ff', color: 'white', padding: '40px 20px', textAlign: 'center', borderBottom: '8px solid #00008b' },
  container: { maxWidth: '1200px', margin: '40px auto', width: '95%', flex: 1 },
  flexLayout: { display: 'flex', gap: '30px' },
  sidebar: { width: '280px', backgroundColor: 'white', border: '3px solid black', padding: '20px', height: 'fit-content' },
  sectionHeader: { fontWeight: 'bold', borderBottom: '2px solid black', marginBottom: '15px', paddingBottom: '5px', fontSize: '18px' },
  detailBadge: { background: '#f8fafc', border: '2px solid black', padding: '8px 15px', fontWeight: 'bold' },
};