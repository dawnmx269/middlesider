import { useState, useEffect, useMemo, useRef, useCallback } from "react"
// 'html2canvas' import 오류 발생으로 인해 주석 처리하고, HTML의 <script> 태그를 통해 전역 변수로 사용하도록 변경합니다.
// import html2canvas from "html2canvas" 
// 전역 변수로 'html2canvas'를 사용하기 위해 ESLint 경고를 무시합니다.
/* global html2canvas */

// Firebase 관련 import
import { initializeApp } from 'firebase/app'
import { doc, collection, query, onSnapshot, runTransaction, setDoc, getFirestore } from 'firebase/firestore'
import { getAuth, signInWithCustomToken, signInAnonymously } from 'firebase/auth'
import logoGif from "./assets/logo.gif"
import CircleDiagram from "./components/CircleDiagram.jsx"
import middlesiderImg from "./assets/middlesider.png"
import insiderImg from "./assets/insider.png"
import outsiderImg from "./assets/outsider.png"
import ResultPage from "./pages/ResultPage.jsx"
import DataPage from "./pages/DataPage.jsx"

// --- 0. HTML Head에 CDN 추가 (html2canvas 로드) ---
// Note: React 컴포넌트 내부에서 직접 <script>를 추가할 수는 없지만, 
// Immersive 환경은 <script> 태그를 외부에서 로드할 수 있도록 허용합니다.
// 그러나 React 환경에서는 일반적으로 CDN을 통해 로드된 라이브러리는 window 객체에서 전역으로 접근 가능합니다.

// --- 1. Firebase Setup & Utilities (모든 페이지에서 사용되는 공통 로직) ---

// Firebase 설정 (firebase.js와 동일한 설정 사용)
const firebaseConfig = {
  apiKey: "AIzaSyDOTUDrn12jNckfSEFQVKH2gBpH7pW2QOg",
  authDomain: "middlesider-b3fa8.firebaseapp.com",
  projectId: "middlesider-b3fa8",
  storageBucket: "middlesider-b3fa8.firebasestorage.app",
  messagingSenderId: "67816895994",
  appId: "1:67816895994:web:dce980fe033899d9a5a043",
  measurementId: "G-Y2MQ1WWVHT"
}

// 환경 변수 설정 (있는 경우 사용)
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let isAuthReady = false;

// 인증 헬퍼 함수
const authenticate = async () => {
  if (isAuthReady) return;
  try {
    if (initialAuthToken) {
      await signInWithCustomToken(auth, initialAuthToken);
    } else {
      await signInAnonymously(auth);
    }
    isAuthReady = true;
    console.log("Firebase authenticated successfully.");
  } catch (error) {
    console.error("Firebase authentication failed (Anonymously signing in):", error);
    isAuthReady = true;
  }
};

// 개별 테스트 결과를 저장하는 함수
const saveTestResult = async (score, type) => {
  if (!isAuthReady) return { success: false, error: "Auth not ready" };
  try {
    const collectionPath = `artifacts/${appId}/public/data/test_results`;
    const newDocRef = doc(collection(db, collectionPath));
    await setDoc(newDocRef, {
      score,
      type,
      timestamp: new Date().toISOString(),
      userId: auth.currentUser?.uid || 'anonymous',
    });
    return { success: true, id: newDocRef.id };
  } catch (error) {
    console.error("Error saving test result:", error);
    return { success: false, error: error.message };
  }
};

// 중앙 통계 카운터를 업데이트하는 함수 (트랜잭션 사용)
const updateStatisticsCounter = async (type) => {
  if (!isAuthReady) return { success: false, error: "Auth not ready" };
  if (!['insider', 'outsider', 'middlesider'].includes(type)) return { success: false, error: "Invalid type" };

  const docPath = `artifacts/${appId}/public/data/statistics/counts`;
  const docRef = doc(db, docPath);

  try {
    await runTransaction(db, async (transaction) => {
      const docSnapshot = await transaction.get(docRef);
      if (!docSnapshot.exists()) {
        transaction.set(docRef, { 
          total: 1, 
          insider: type === 'insider' ? 1 : 0,
          outsider: type === 'outsider' ? 1 : 0,
          middlesider: type === 'middlesider' ? 1 : 0,
        });
      } else {
        const currentData = docSnapshot.data();
        const updateData = {
          total: (currentData.total || 0) + 1,
          [type]: (currentData[type] || 0) + 1,
        };
        transaction.update(docRef, updateData);
      }
    });
    return { success: true };
  } catch (error) {
    console.error("Error updating statistics counter:", error);
    return { success: false, error: error.message };
  }
};

// 개별 결과 (점 찍기 용) 구독 함수
const subscribeToTestResults = (callback) => {
  if (!isAuthReady) return () => {}; 
  const collectionPath = `artifacts/${appId}/public/data/test_results`;
  const q = query(collection(db, collectionPath));

  return onSnapshot(q, (snapshot) => {
    const results = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(results);
  }, (error) => {
    console.error("Error subscribing to test results:", error);
    callback([]);
  });
};

// 중앙 통계 카운터 구독 함수
const subscribeToStatistics = (callback) => {
  if (!isAuthReady) return () => {}; 
  const docPath = `artifacts/${appId}/public/data/statistics/counts`;
  const docRef = doc(db, docPath);

  return onSnapshot(docRef, (docSnapshot) => {
    const data = docSnapshot.exists() ? docSnapshot.data() : { insider: 0, outsider: 0, middlesider: 0, total: 0 };
    const stats = {
      insider: data.insider || 0,
      outsider: data.outsider || 0,
      middlesider: data.middlesider || 0,
      total: data.total || 0,
    };
    callback(stats);
  }, (error) => {
    console.error("Error subscribing to statistics:", error);
    callback({ total: 0, insider: 0, outsider: 0, middlesider: 0 });
  });
};


// --- 2. Shared Data & Configuration ---

const QUESTIONS = [
  {
    id: 1,
    text: "조별활동을 할 때 나의 역할은?",
    options: [
      { text: "팀의 흐름을 먼저 잡고 먼저 나서서 팀장을 맡는 편이다", type: "insider", score: 1 },
      { text: "정해진 역할만 조용히 맡아서 처리하는 편이다", type: "outsider", score: 1 },
      { text: "필요한 순간에 나서서 일을 처리하며 빈자리를 자연스럽게 채우는 편이다", type: "middlesider", score: 1 },
      { text: "방향성이 어긋날때 자연스럽게 사람들을 이끌어가는 편이다", type: "insider", score: 1 }
    ]
  },
  {
    id: 2,
    text: "친구가 나를 소개할 때 가장 어울리는 말은?",
    options: [
      { text: "이 친구는 사람들하고 빨리 친해져", type: "insider", score: 1 },
      { text: "얘는 혼자 보내는 시간을 제일 좋아해", type: "outsider", score: 1 },
      { text: "은근히 다정하고 필요할 때 나타나는 스타일이야", type: "middlesider", score: 1 },
      { text: "그 모임의 분위기 따라 다르게 보이는 매력이 있어", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 3,
    text: "처음으로 간 모임에서 내가 향하는 곳은?",
    options: [
      { text: "대화의 중심 테이블", type: "insider", score: 1 },
      { text: "사람이 없는 구석진 곳", type: "outsider", score: 1 },
      { text: "간식 테이블 근처", type: "middlesider", score: 1 },
      { text: "사람들이 적당히 있는 자리", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 4,
    text: "첫인상에 대해 사람들이 가장 많이 하는 말은?",
    options: [
      { text: "친해지기 쉽고 편했어", type: "insider", score: 1 },
      { text: "말 걸기 어렵고 조금 무서웠어", type: "outsider", score: 1 },
      { text: "사람들마다 느꼈던 내 첫 인상이 다 다르더라", type: "middlesider", score: 1 },
      { text: "남들과는 다른 느낌에 계속 시선이 갔어", type: "outsider", score: 1 }
    ]
  },
  {
    id: 5,
    text: "카페에서 메뉴 고를 때 나는?",
    options: [
      { text: "시그니처 메뉴부터 본다", type: "insider", score: 1 },
      { text: "나는 무조건 말차라뗴! 어딜가도 그 메뉴만 찾는다", type: "outsider", score: 1 },
      { text: "그날 기분에 따라 달라진다", type: "middlesider", score: 1 },
      { text: "맨날 마시던 아메리카노만 고른다", type: "insider", score: 1 }
    ]
  },
  {
    id: 6,
    text: "나의 SNS 피드를 보면 가장 많은 유형은?",
    options: [
      { text: "친구들의 근황과 일상", type: "insider", score: 1 },
      { text: "취향 계정이나 나만 아는 해외 아티스트", type: "outsider", score: 1 },
      { text: "일상 취향이 적당히 섞임", type: "middlesider", score: 1 },
      { text: "여러개의 계정을 가지고 있어서 계정마다 분위기가 다름", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 7,
    text: "새로운 취향을 만날 때 나의 반응은?",
    options: [
      { text: "내 전문이지! 금방 시도해보고 공유한다", type: "insider", score: 1 },
      { text: "이미 모두가 알고 유행하는거면 관심을 두지 않는다", type: "outsider", score: 1 },
      { text: "괜찮으면 슬쩍 내 취향에 추가한다", type: "middlesider", score: 1 },
      { text: "사람들과 얘기 나눌 때 참고용으로 저장한다", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 8,
    text: "사람들이 많은 자리에서의 나는?",
    options: [
      { text: "바로 옆 사람에게 말을 걸며 빠르게 분위기에 녹아든다", type: "insider", score: 1 },
      { text: "구석 자리에서 혼자 조용히 주변을 관찰한다", type: "outsider", score: 1 },
      { text: "여러 사람들과 이야기를 나누며 돌아다닌다", type: "middlesider", score: 1 },
      { text: "한두 명과 깊게 이야기한다", type: "outsider", score: 1 }
    ]
  },
  {
    id: 9,
    text: "약속 시간이 애매하게 비었을 때 나는?",
    options: [
      { text: "사람들과 잠깐이라도 만난다", type: "insider", score: 1 },
      { text: "혼자 산책하거나 쇼핑하는 등 혼자만의 시간을 보낸다", type: "outsider", score: 1 },
      { text: "그때그때 할만한 활동을 찾는다", type: "middlesider", score: 1 },
      { text: "할일없이 돌아다니며 시간을 떼운다", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 10,
    text: "내가 책을 고르는 기준은?",
    options: [
      { text: "베스트셀러 리스트에 있는 책이나 유명한 신간", type: "insider", score: 1 },
      { text: "사람들이 잘 모르는 작가의 시집이나 심오한 책들", type: "outsider", score: 1 },
      { text: "책을 굳이 찾아 읽지 않기에 대충 집에 있었지만 갑자기 흥미로워 보이는 책들", type: "middlesider", score: 1 },
      { text: "독립출판과 베스트셀러 책들 중, 다양한 장르의 책을 골라 읽음", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 11,
    text: "새로운 선택지를 앞두고 헷갈릴 때?",
    options: [
      { text: "여러 사람들에게 의견을 물어보고 충분히 고민한 다음 선택한다", type: "insider", score: 1 },
      { text: "언제나 가던 그 길을 자연스럽게 선택한다", type: "outsider", score: 1 },
      { text: "지금 상황에 제일 자연스러운 쪽을 고른다", type: "middlesider", score: 1 },
      { text: "저번에는 이런 선택을 했으니, 이번에는 다른 선택을 해본다", type: "middlesider", score: 1 }
    ]
  },
  {
    id: 12,
    text: "갈등 상황이 생겼을 때 나의 태도는?",
    options: [
      { text: "바로 대화로 풀려고 한다", type: "insider", score: 1 },
      { text: "시간을 두고 내 감정을 정리한다", type: "outsider", score: 1 },
      { text: "분위기가 부드러워질 틈을 기다린다", type: "middlesider", score: 1 },
      { text: "양쪽 말을 모두 듣고 균형을 잡으려 한다", type: "middlesider", score: 1 }
    ]
  }
]

const TYPE_COLORS = {
  insider: "#10B981", // Tailwind green-500
  outsider: "#EF4444", // Tailwind red-500
  middlesider: "#4F46E5" // Tailwind indigo-600
}

const RESULT_CONTENT = {
  middlesider: {
    badge: "미들-사이더",
    title: "당신은 미들사이더!",
    topText: "자기만의 황금의 중용을 지키는 당신,\n아주 멋진 미들사이더이군요!",
    bottomText: "브랜드 Middl-Sider와 함께\n당신 안의 애매함을 마주해보는건 어떠세요?",
    image: middlesiderImg
  },
  insider: {
    badge: "인-사이더",
    title: "당신은 인사이더!",
    topText: "항상 유행의 선두자이신 당신,\n멋진 인사이더이시군요!",
    bottomText: "가끔은 벗어나고 싶은 생각이 들지는 않으신가요? Middle-Sider에서 나의 숨겨진 나의 애매함을 발견해보세요!",
    image: insiderImg
  },
  outsider: {
    badge: "아웃-사이더",
    title: "당신은 아웃사이더!",
    topText: "규격에서 벗어나 나만의 길을 가는 당신,\n멋진 아웃사이더이시군요!",
    bottomText: "항상 동떨어져 있어 외로울때면 은근슬쩍 선안으로 발을 걸쳐보세요. Middle-Sider는 그런 당신을 응원할거랍니다!",
    image: outsiderImg
  }
}

const isValidScore = (score) => {
  if (!score || typeof score !== 'object') return false
  return (
    typeof score.insider === "number" &&
    typeof score.outsider === "number" &&
    typeof score.middlesider === "number"
  )
}

const getMainType = (score) => {
  const entries = [
    ["insider", score.insider],
    ["outsider", score.outsider],
    ["middlesider", score.middlesider]
  ]

  entries.sort((a, b) => b[1] - a[1])

  const maxValue = entries[0][1]
  const tied = entries.filter(([, value]) => value === maxValue)

  // 동점일 경우 middlesider를 우선시
  if (tied.length > 1) {
    const middlesiderEntry = tied.find(([type]) => type === "middlesider")
    if (middlesiderEntry) {
      return "middlesider"
    }
  }

  return entries[0][0]
}

const checkTied = (score) => {
    if (!score || typeof score !== 'object') return { isTied: false }
    
    const entries = [
      ["insider", score.insider || 0],
      ["outsider", score.outsider || 0],
      ["middlesider", score.middlesider || 0]
    ]
    
    entries.sort((a, b) => b[1] - a[1])
    const maxValue = entries[0][1]
    const tied = entries.filter(([, value]) => value === maxValue)
    
    if (tied.length === 1) {
      return { isTied: false }
    }
    
    const tiedTypes = tied.map(([type]) => type)
    
    if (tiedTypes.includes('insider') && tiedTypes.includes('middlesider')) {
      return { isTied: true, overlapZone: 'insider-middlesider' }
    }
    
    if (tiedTypes.includes('middlesider') && tiedTypes.includes('outsider')) {
      return { isTied: true, overlapZone: 'middlesider-outsider' }
    }
    
    return { isTied: true, overlapZone: 'middlesider' }
}

// --- 3. StartPage Component (외부 파일 참조 오류 해결) ---

const StartPage = ({ onStart }) => {
  const [participantCount, setParticipantCount] = useState(0)

  useEffect(() => {
    // 실시간으로 통계 구독 (통계 문서의 total 사용)
    const unsubscribe = subscribeToStatistics((stats) => {
      setParticipantCount(stats.total || 0)
    })

    // 컴포넌트 언마운트 시 구독 해제
    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [])

  return (
    <div className="start-page">
      <div className="start-card">
        <img src={logoGif} alt="middle-sider" className="start-logo-img" />

        <h2 className="start-title">나는 어디에 속할까?</h2>

        <p className="start-subtitle">
          나는 미들사이더일까?<br />
          혹은 인사이더, 아웃사이더일까?
        </p>

        <div className="start-info-box">
          <div className="info-row">
            <span className="info-icon">⏱</span>
            <span className="info-text">소요시간: 약 2분</span>
          </div>
          <div className="info-row">
            <span className="info-icon">📝</span>
            <span className="info-text">총 12개의 질문</span>
          </div>
        </div>

        <p className="start-participants">
          현재 총 <strong>{participantCount.toLocaleString()}</strong>명이 참여했어요!
        </p>

        <button className="start-button" onClick={onStart}>
          테스트 시작하기 <span className="button-arrow">›</span>
        </button>
      </div>
    </div>
  )
}

// --- 4. QuizPage Component (외부 파일 참조 오류 해결) ---

const QuizPage = ({ score, setScore, currentIndex, setCurrentIndex, onFinish }) => {
  const totalQuestions = QUESTIONS.length
  const question = QUESTIONS[currentIndex]
  
  // 현재 App.jsx 로직에서는 개별 답변 저장이 없으므로, UX를 위해 임시로 false 처리
  const isQuestionAnswered = false;

  // 질문 번호에 따른 타이틀 결정
  const getQuizTitle = () => {
    const questionNumber = currentIndex + 1
    if (questionNumber >= 1 && questionNumber <= 4) {
      return "WHO-. 나는 어떤 사람일까?"
    } else if (questionNumber >= 5 && questionNumber <= 8) {
      return "WHAT-. 나는 어떻게 행동할까?"
    } else if (questionNumber >= 9 && questionNumber <= 12) {
      return "HOW-. 나는 어떻게 살아갈까?"
    }
    return ""
  } 

  const handleAnswer = (option) => {
    // 점수 업데이트
    setScore(prev => ({
      ...prev,
      [option.type]: prev[option.type] + option.score
    }))

    // 다음 질문으로 이동
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(prev => prev + 1)
    } else {
      // 모든 질문 완료
      setTimeout(onFinish, 200)
    }
  }

  return (
    <div className="quiz-page">
      <div className="quiz-card">
        <div className="quiz-title-section">
          <h1 className="quiz-title">{getQuizTitle()}</h1>
        </div>
        
        <div className="quiz-progress">
          <div className="progress-text">
            질문 {currentIndex + 1} / {totalQuestions}
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${((currentIndex + 1) / totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="quiz-question">
          <h2>{question.text}</h2>
        </div>

        <div className="quiz-options">
          {question.options.map((option, index) => {
            return (
              <button
                key={index}
                className="quiz-option"
                onClick={() => handleAnswer(option)}
                disabled={isQuestionAnswered} 
              >
                {option.text}
              </button>
            )
          })}
        </div>

      </div>
    </div>
  )
}


// --- 5. ResultPage Component는 pages/ResultPage.jsx에서 import하여 사용 ---
// (App.jsx의 중복 정의 제거됨)


// --- 6. DataPage Component는 pages/DataPage.jsx에서 import하여 사용 ---
// (App.jsx의 중복 정의 제거됨)

// --- 7. Main App Component (사용자 로직 통합 및 강화) ---

const App = () => {
  // LocalStorage에서 저장된 페이지 복원, 없으면 "start"
  const [page, setPage] = useState(() => {
    const savedPage = localStorage.getItem('middlesider_current_page')
    return savedPage || "start"
  })
  
  // LocalStorage에서 저장된 결과 복원
  const [score, setScore] = useState(() => {
    const savedResult = localStorage.getItem('middlesider_result')
    if (savedResult) {
      try {
        const parsed = JSON.parse(savedResult)
        // 최소한의 구조 보장
        return parsed.score || { insider: 0, outsider: 0, middlesider: 0 }
      } catch (e) {
        console.error("Error parsing middlesider_result from localStorage:", e);
        return { insider: 0, outsider: 0, middlesider: 0 }
      }
    }
    return { insider: 0, outsider: 0, middlesider: 0 }
  })
  
  // LocalStorage에서 저장된 현재 질문 인덱스 복원
  const [currentIndex, setCurrentIndex] = useState(() => {
    const savedIndex = localStorage.getItem('middlesider_quiz_index')
    // 현재 페이지가 'quiz'가 아니라면 인덱스를 0으로 초기화
    return (savedIndex && page === "quiz") ? parseInt(savedIndex, 10) : 0 
  })

  // 1. Firebase 인증 및 초기화
  useEffect(() => {
    authenticate();
  }, [])
  
  // 2. 페이지 상태가 변경될 때마다 localStorage에 저장
  useEffect(() => {
    localStorage.setItem('middlesider_current_page', page)
  }, [page])
  
  // 3. currentIndex가 변경될 때마다 localStorage에 저장
  useEffect(() => {
    localStorage.setItem('middlesider_quiz_index', currentIndex.toString())
  }, [currentIndex])
  
  // 4. score가 변경될 때마다 localStorage에 저장 (Quiz 진행 중 및 결과 페이지)
  useEffect(() => {
    if (page === "quiz" || page === "result") {
      const resultData = {
        score: score,
        savedAt: new Date().toISOString()
      }
      localStorage.setItem('middlesider_result', JSON.stringify(resultData))
    }
  }, [score, page])

  const handleStart = () => {
    setScore({ insider: 0, outsider: 0, middlesider: 0 })
    setCurrentIndex(0)
    setPage("quiz")
    // 새로운 테스트 시작 시 모든 저장 상태 초기화
    localStorage.removeItem('middlesider_result')
    localStorage.removeItem('middlesider_quiz_index')
    localStorage.removeItem('middlesider_saved_to_firebase') // **Firebase 중복 저장 방지 플래그 초기화**
  }

  const handleFinish = () => {
    // 퀴즈를 완료했으므로 인덱스는 초기화
    setCurrentIndex(0); 
    setPage("result")
  }

  const handleRestart = () => {
    setScore({ insider: 0, outsider: 0, middlesider: 0 })
    setCurrentIndex(0)
    setPage("start")
    // 모든 LocalStorage 항목 삭제
    localStorage.removeItem('middlesider_result')
    localStorage.removeItem('middlesider_current_page')
    localStorage.removeItem('middlesider_quiz_index')
    localStorage.removeItem('middlesider_saved_to_firebase') // **Firebase 중복 저장 방지 플래그 초기화**
  }

  const handleGoToData = () => {
    setPage("data")
  }

  const handleBackFromData = () => {
    // 데이터 페이지에서 돌아올 때는 결과 페이지로 이동 (사용자 경험 개선)
    setPage("result")
  }
  
  // 뷰 라우팅
  if (page === "start") {
    return <StartPage onStart={handleStart} />
  }

  if (page === "quiz") {
    // 퀴즈 페이지에서 새로고침 시 currentIndex를 복원하도록 수정된 QuizPage
    return (
      <QuizPage
        score={score}
        setScore={setScore}
        currentIndex={currentIndex}
        setCurrentIndex={setCurrentIndex}
        onFinish={handleFinish}
      />
    )
  }

  if (page === "data") {
    return <DataPage onBack={handleBackFromData} />
  }

  // page === "result" 또는 기본값
  // score가 유효하지 않으면 (예: LocalStorage가 비어있고 'result' 페이지로 이동했을 경우) start로 리다이렉트
  if (!isValidScore(score) || score.insider + score.outsider + score.middlesider === 0) {
      // 퀴즈를 완료하지 않은 상태로 'result' 페이지에 진입하면 'start'로 돌림
      if (page === 'result') {
          // 상태를 업데이트하고 다음 렌더링 시 start 페이지를 표시
          setTimeout(() => setPage("start"), 0); 
      }
      return <StartPage onStart={handleStart} />; // 첫 렌더링에 보여줄 페이지
  }
  
  return <ResultPage score={score} onRestart={handleRestart} onGoToData={handleGoToData} />
}

export default App