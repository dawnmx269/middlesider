# Firebase 보안 규칙 배포 가이드

## 1. Firebase 콘솔에서 배포하기

### 방법 1: Firebase Console 웹사이트 사용
1. [Firebase Console](https://console.firebase.google.com/) 접속
2. 프로젝트 `middlesider-b3fa8` 선택
3. 왼쪽 메뉴에서 **Firestore Database** 클릭
4. **규칙** 탭 클릭
5. `firestore.rules` 파일의 내용을 복사하여 붙여넣기
6. **게시** 버튼 클릭

### 방법 2: Firebase CLI 사용 (터미널)
```bash
# Firebase CLI 설치 (아직 설치하지 않은 경우)
npm install -g firebase-tools

# Firebase 로그인
firebase login

# 프로젝트 초기화 (아직 안 한 경우)
firebase init firestore

# 규칙 배포
firebase deploy --only firestore:rules
```

## 2. 규칙 설명

현재 설정된 규칙은 다음 컬렉션/문서에 대해 **모든 사용자가 읽기/쓰기 모두 가능**하도록 설정되어 있습니다:

### 허용된 경로:
- ✅ `testResults/{document=**}` - 테스트 결과 저장/조회
- ✅ `statistics/{document=**}` - 통계 데이터 읽기/쓰기
- ✅ `stats/{document=**}` - 참여자 수 통계
- ✅ `artifacts/{appId}/{document=**}` - App.jsx에서 사용하는 경로

### 주의사항:
⚠️ 현재 규칙은 **모든 사용자에게 공개 접근**을 허용합니다.
프로덕션 환경에서는 필요에 따라 인증 기반 규칙으로 변경하는 것을 권장합니다.

## 3. 보안 규칙 개선 예시 (선택사항)

더 안전한 규칙으로 변경하려면:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 인증된 사용자만 접근 허용
    match /testResults/{document=**} {
      allow read: if true; // 누구나 읽기 가능
      allow write: if request.auth != null; // 인증된 사용자만 쓰기
    }
    
    // 통계는 누구나 읽기 가능, 쓰기는 인증된 사용자만
    match /statistics/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    // 참여자 통계도 동일
    match /stats/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    
    match /artifacts/{appId}/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

