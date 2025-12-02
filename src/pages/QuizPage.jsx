import { useState, useMemo } from "react"
import { questions } from "../data/questions"

// 배열을 랜덤으로 섞는 함수
const shuffleArray = (array) => {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

const QuizPage = ({ score, setScore, currentIndex, setCurrentIndex, onFinish }) => {
  const [isCompleted, setIsCompleted] = useState(false)
  const question = questions[currentIndex]
  const progress = ((currentIndex + (isCompleted ? 1 : 0)) / questions.length) * 100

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

  // 질문이 바뀔 때마다 선택지를 랜덤으로 섞음
  const shuffledOptions = useMemo(() => {
    if (!question) return []
    return shuffleArray(question.options)
  }, [currentIndex])

  const handleSelect = (type) => {
    setScore(prev => ({
      ...prev,
      [type]: prev[type] + 1
    }))

    const isLast = currentIndex === questions.length - 1
    if (isLast) {
      // 마지막 질문이면 완료 상태로 변경
      setIsCompleted(true)
    } else {
      setCurrentIndex(prev => prev + 1)
    }
  }

  if (!question) {
    return <div className="quiz-page">질문이 없습니다</div>
  }

  // 완료 상태면 결과보기 버튼 표시
  if (isCompleted) {
    return (
      <div className="quiz-page">
        <div className="quiz-card">
          <div className="quiz-progress">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: '100%' }}
              />
            </div>
            <p className="progress-text">
              {questions.length} / {questions.length}
            </p>
          </div>

          <div className="quiz-complete">
            <div className="complete-emoji">🎉</div>
            <h2 className="complete-title">테스트 완료!</h2>
            <p className="complete-subtitle">당신은 어떤 사람일까요?</p>
          </div>

          <button className="result-button" onClick={onFinish}>
            결과 보기 <span className="button-arrow">›</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="quiz-page">
      <div className="quiz-card">
        <div className="quiz-title-section">
          <h1 className="quiz-title">{getQuizTitle()}</h1>
        </div>

        <div className="quiz-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="progress-text">
            {currentIndex + 1} / {questions.length}
          </p>
        </div>

        <div className="quiz-question">
          <h2>{question.text}</h2>
        </div>

        <div className="quiz-options">
          {shuffledOptions.map((option, index) => (
            <button 
              key={index} 
              className="quiz-option"
              onClick={() => handleSelect(option.type)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default QuizPage
