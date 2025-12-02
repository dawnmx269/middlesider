import { initializeApp } from "firebase/app"
import { getFirestore, doc, getDoc, setDoc, increment, collection, addDoc, query, orderBy, limit, getDocs, serverTimestamp, onSnapshot } from "firebase/firestore"


const firebaseConfig = {
  apiKey: "AIzaSyDOTUDrn12jNckfSEFQVKH2gBpH7pW2QOg",
  authDomain: "middlesider-b3fa8.firebaseapp.com",
  projectId: "middlesider-b3fa8",
  storageBucket: "middlesider-b3fa8.firebasestorage.app",
  messagingSenderId: "67816895994",
  appId: "1:67816895994:web:dce980fe033899d9a5a043",
  measurementId: "G-Y2MQ1WWVHT"
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

// 참여자 수 가져오기 (실제 testResults 컬렉션 개수로 계산)
export const getParticipantCount = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, "testResults"))
    return querySnapshot.size
  } catch (error) {
    console.error("Error getting participant count:", error)
    return 0
  }
}

// 참여자 수 증가
export const incrementParticipantCount = async () => {
  try {
    const docRef = doc(db, "stats", "participants")
    await setDoc(docRef, { count: increment(1) }, { merge: true })
  } catch (error) {
    console.error("Error incrementing participant count:", error)
  }
}

// 결과 타입을 통계 필드명으로 매핑
const mapTypeToStatField = (type) => {
  const mapping = {
    "middlesider": "middle",
    "insider": "in",
    "outsider": "out"
  }
  return mapping[type] || null
}

// 통계 업데이트 (increment 사용)
export const incrementStatistics = async (resultType) => {
  try {
    const fieldName = mapTypeToStatField(resultType)
    if (!fieldName) {
      console.error(`❌ 알 수 없는 결과 타입: ${resultType}`)
      return { success: false, error: `알 수 없는 결과 타입: ${resultType}` }
    }

    console.log(`📊 통계 업데이트 시작: 타입=${resultType}, 필드=${fieldName}`)
    
    const statsRef = doc(db, "statistics", "total_counts")
    
    // 문서 존재 여부 확인
    const statsSnap = await getDoc(statsRef)
    
    if (!statsSnap.exists()) {
      // 문서가 없으면 초기값으로 생성
      console.log(`📝 통계 문서가 없어서 초기화합니다.`)
      await setDoc(statsRef, {
        middle: 0,
        in: 0,
        out: 0
      })
      console.log(`✅ 통계 문서 초기화 완료`)
    }
    
    // increment를 사용하여 해당 필드 증가
    await setDoc(statsRef, {
      [fieldName]: increment(1)
    }, { merge: true })
    
    console.log(`✅ 통계 업데이트 완료: ${fieldName} 필드가 1 증가했습니다.`)
    
    // 업데이트 후 확인
    const updatedSnap = await getDoc(statsRef)
    if (updatedSnap.exists()) {
      const data = updatedSnap.data()
      console.log(`📊 현재 통계:`, {
        middle: data.middle || 0,
        in: data.in || 0,
        out: data.out || 0
      })
    }
    
    return { success: true }
  } catch (error) {
    console.error("❌ 통계 업데이트 실패:", error)
    console.error("에러 상세:", {
      message: error.message,
      code: error.code,
      stack: error.stack
    })
    return { success: false, error: error.message }
  }
}

// updateStatisticsCounter는 updateTypeStatistics를 사용 (insider, middlesider, outsider 필드 직접 업데이트)
export const updateStatisticsCounter = async (type) => {
  // updateTypeStatistics를 사용하여 statistics/total_counts 문서의 필드 직접 업데이트
  try {
    await updateTypeStatistics(type)
    return { success: true }
  } catch (error) {
    console.error("통계 카운터 업데이트 실패:", error)
    return { success: false, error: error.message }
  }
}

// 통계 가져오기
export const getStatistics = async () => {
  try {
    const statsRef = doc(db, "statistics", "total_counts")
    const statsSnap = await getDoc(statsRef)
    
    if (statsSnap.exists()) {
      const data = statsSnap.data()
      return {
        middle: data.middle || 0,
        in: data.in || 0,
        out: data.out || 0
      }
    } else {
      // 문서가 없으면 기본값 반환
      return {
        middle: 0,
        in: 0,
        out: 0
      }
    }
  } catch (error) {
    console.error("❌ 통계 가져오기 실패:", error)
    return {
      middle: 0,
      in: 0,
      out: 0
    }
  }
}

// 통계 실시간 구독
export const subscribeToStatistics = (callback) => {
  const statsRef = doc(db, "statistics", "total_counts")
  
  const unsubscribe = onSnapshot(statsRef, (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data()
      const middleCount = data.middle || 0
      const inCount = data.in || 0
      const outCount = data.out || 0
      const total = middleCount + inCount + outCount
      
      callback({
        total: total,
        middle: middleCount,
        in: inCount,
        out: outCount
      })
    } else {
      callback({ total: 0, middle: 0, in: 0, out: 0 })
    }
  }, (error) => {
    console.error("Error subscribing to statistics:", error)
    callback({ total: 0, middle: 0, in: 0, out: 0, error: true })
  })

  return unsubscribe
}

// 테스트 결과 저장
export const saveTestResult = async (score, type) => {
  try {
    console.log(`🔥 테스트 결과 저장 시작:`, { type, score })
    
    const resultData = {
      score: {
        insider: score.insider,
        outsider: score.outsider,
        middlesider: score.middlesider
      },
      type, // "insider", "outsider", "middlesider"
      timestamp: serverTimestamp()
    }

    const docRef = await addDoc(collection(db, "testResults"), resultData)
    console.log("✅ Firestore 테스트 결과 저장 성공:", docRef.id)
    console.log("✅ 저장된 데이터:", resultData)
    console.log("✅ 컬렉션 경로: testResults")

    // 통계 업데이트 (별도로 처리하여 테스트 결과 저장 후에도 통계 업데이트 실패가 전체를 막지 않도록)
    // updateTypeStatistics를 사용하여 middlesider, insider, outsider 필드 직접 업데이트
    try {
      await updateTypeStatistics(type)
      console.log(`✅ 통계 업데이트 성공: ${type} 필드 1 증가`)
    } catch (statsError) {
      console.error("⚠️ 테스트 결과는 저장되었지만 통계 업데이트 중 오류 발생:", statsError)
    }

    return { success: true, id: docRef.id }
  } catch (error) {
    console.error("❌ Firestore 저장 실패:", error)
    console.error("에러 상세:", {
      message: error.message,
      code: error.code,
      stack: error.stack
    })
    return { success: false, error: error.message }
  }
}


// 모든 테스트 결과 가져오기
export const getAllTestResults = async (maxResults = 100) => {
  try {
    const q = query(
      collection(db, "testResults"),
      orderBy("timestamp", "desc"),
      limit(maxResults)
    )
    
    const querySnapshot = await getDocs(q)
    const results = []
    
    querySnapshot.forEach((doc) => {
      results.push({
        id: doc.id,
        ...doc.data()
      })
    })
    
    return results
  } catch (error) {
    console.error("Error getting test results:", error)
    return []
  }
}

// 타입별 통계 가져오기
export const getTypeStatistics = async () => {
  try {
    const results = await getAllTestResults(1000) // 최대 1000개 결과로 통계 계산
    
    const stats = {
      total: results.length,
      insider: 0,
      outsider: 0,
      middlesider: 0
    }
    
    results.forEach((result) => {
      if (result.type && stats.hasOwnProperty(result.type)) {
        stats[result.type]++
      }
    })
    
    return stats
  } catch (error) {
    console.error("Error getting type statistics:", error)
    return {
      total: 0,
      insider: 0,
      outsider: 0,
      middlesider: 0
    }
  }
}

// 실시간으로 테스트 결과 구독 (모든 데이터 가져오기)
export const subscribeToTestResults = (callback) => {
  try {
    console.log("🔵 subscribeToTestResults 호출됨 - testResults 컬렉션 구독 시작")
    
    // orderBy 없이 전체 컬렉션 가져오기 (더 안정적)
    // limit 제거하여 모든 데이터 가져오기
    // 인증 없이도 공개 읽기가 가능한 testResults 컬렉션 사용
    const q = query(collection(db, "testResults"))
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      console.log(`🔄 [실시간 업데이트] onSnapshot 콜백 실행 - 문서 개수: ${querySnapshot.size}`)
      
      const results = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        results.push({
          id: doc.id,
          ...data
        })
      })
      
      console.log(`✅ [실시간 업데이트] 총 ${results.length}개의 결과를 수집했습니다.`)
      if (querySnapshot.size > 0) {
        console.log(`✨ [실시간 업데이트] 최신 결과:`, results[0])
      }
      
      // 클라이언트 사이드에서 정렬 (timestamp 또는 createdAt 기준)
      results.sort((a, b) => {
        // timestamp가 있으면 timestamp 사용 (Firestore Timestamp 객체)
        let timeA = 0
        let timeB = 0
        
        if (a.timestamp) {
          if (a.timestamp.toDate) {
            timeA = a.timestamp.toDate().getTime()
          } else if (a.timestamp instanceof Date) {
            timeA = a.timestamp.getTime()
          }
        } else if (a.createdAt) {
          timeA = new Date(a.createdAt).getTime()
        }
        
        if (b.timestamp) {
          if (b.timestamp.toDate) {
            timeB = b.timestamp.toDate().getTime()
          } else if (b.timestamp instanceof Date) {
            timeB = b.timestamp.getTime()
          }
        } else if (b.createdAt) {
          timeB = new Date(b.createdAt).getTime()
        }
        
        return timeB - timeA // 최신순 (내림차순)
      })
      
      console.log(`✅ [실시간 업데이트] Firebase에서 ${results.length}개의 테스트 결과를 가져왔습니다.`)
      // 실시간으로 콜백 호출하여 UI 업데이트
      callback(results)
    }, (error) => {
      console.error("❌ Error subscribing to test results:", error)
      console.error("❌ 에러 코드:", error.code)
      console.error("❌ 에러 메시지:", error.message)
      
      // 권한 오류인 경우
      if (error.code === 'permission-denied') {
        console.error("⚠️ 권한 오류: Firestore 보안 규칙을 확인하세요!")
        console.error("⚠️ testResults 컬렉션에 대한 읽기 권한이 필요합니다.")
      }
      
      // 에러 발생 시에도 빈 배열 반환 (UI가 깨지지 않도록)
      callback([])
    })
    
    console.log("✅ subscribeToTestResults 구독 설정 완료")
    return unsubscribe
  } catch (error) {
    console.error("❌ Error setting up subscription:", error)
    console.error("❌ 에러 상세:", {
      code: error.code,
      message: error.message,
      stack: error.stack
    })
    // 에러 발생 시에도 빈 배열로 콜백 호출하여 UI가 깨지지 않도록 함
    callback([])
    return () => {}
  }
}

// 타입별 통계 누적 (statistics/total_counts 문서에 insider middlesider outsider 필드 올리기)
export const updateTypeStatistics = async (type) => {
  try {
    // statistics 컬렉션 안의 total_counts 문서
    const statsRef = doc(db, "statistics", "total_counts")

    // insider middlesider outsider 이 셋 중 하나가 넘어온다고 가정
    await setDoc(
      statsRef,
      {
        [type]: increment(1)
      },
      { merge: true }
    )

    console.log("통계 누적 완료:", type)
  } catch (error) {
    console.error("통계 누적 실패:", error)
  }
}

// statistics/total_counts 통계 문서 실시간 구독
export const subscribeToTypeStatistics = (callback) => {
  const statsRef = doc(db, "statistics", "total_counts")

  return onSnapshot(
    statsRef,
    (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data())
      } else {
        callback({ insider: 0, middlesider: 0, outsider: 0 })
      }
    },
    (error) => {
      console.error("통계 구독 실패:", error)
      callback({ insider: 0, middlesider: 0, outsider: 0 })
    }
  )
}


export { db }

