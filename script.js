/**
 * Public API Playground - Main Logic
 * Handles tab switching, API requests, state management (loading/errors)
 */

document.addEventListener('DOMContentLoaded', () => {
  // ---- TAB SWITCHING LOGIC ----
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remove active from all tabs
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      // Add active to clicked tab
      btn.classList.add('active');
      const targetId = btn.getAttribute('data-target');
      document.getElementById(targetId).classList.add('active');
    });
  });

  // ---- HELPER FUNCTIONS ----

  // Shows a loading spinner and hides placeholders/results
  const showLoading = (containerId, placeholderId, resultId) => {
    const container = document.getElementById(containerId);
    let placeholder = document.getElementById(placeholderId);
    let result = document.getElementById(resultId);

    if (placeholder) placeholder.classList.add('hidden');
    if (result) result.classList.add('hidden');

    // Check if loader already exists, if not create one
    let loader = container.querySelector('.loader-container');
    if (!loader) {
      loader = document.createElement('div');
      loader.className = 'loader-container';
      loader.innerHTML = `
        <div class="loader"></div>
        <p style="margin-top: 1rem; color: var(--text-secondary); font-size: 0.9rem;">Fetching data...</p>
      `;
      loader.style.cssText = 'position: absolute; top:0; left:0; width:100%; height:100%; display:flex; flex-direction:column; justify-content:center; align-items:center; background: rgba(0,0,0,0.4); z-index: 10; border-radius: inherit;';
      container.appendChild(loader);
    }
    loader.classList.remove('hidden');
    
    // Remove previous error messages
    const existingError = container.querySelector('.error-msg');
    if (existingError) {
      existingError.remove();
    }
  };

  // Hides loading spinner and shows the result element
  const hideLoadingAndShowResult = (containerId, resultId) => {
    const container = document.getElementById(containerId);
    const loader = container.querySelector('.loader-container');
    if (loader) loader.classList.add('hidden');
    
    const result = document.getElementById(resultId);
    if (result) {
      result.classList.remove('hidden');
    }
  };

  // Displays an error message neatly within the UI
  const showError = (containerId, errorMessage) => {
    const container = document.getElementById(containerId);
    const loader = container.querySelector('.loader-container');
    if (loader) loader.classList.add('hidden');

    // Create error message element
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-msg';
    errorDiv.style.cssText = 'color: #ef4444; background: rgba(239, 68, 68, 0.1); padding: 1rem; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.3); text-align: center; width: 100%; max-width: 300px; animation: fadeIn 0.3s;';
    
    errorDiv.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-bottom:0.5rem;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p style="font-weight:600;">Oops, something went wrong.</p>
      <p style="font-size:0.85rem; margin-top:0.25rem;">${errorMessage}</p>
    `;
    container.appendChild(errorDiv);
  };

  // Show a toast notification
  const showToast = (message) => {
    const toast = document.getElementById('toast');
    document.getElementById('toast-message').textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  };

  // ---- API 1: DOG FINDER ----
  const getDogBtn = document.getElementById('get-dog-btn');
  const copyDogUrlBtn = document.getElementById('copy-dog-url-btn');
  const dogImage = document.getElementById('dog-image');
  const dogBreed = document.getElementById('dog-breed');
  let currentDogUrl = '';

  getDogBtn.addEventListener('click', async () => {
    showLoading('dog-display', 'dog-placeholder', 'dog-result');
    copyDogUrlBtn.disabled = true;

    try {
      // Calling the Dog API correctly using fetch and async/await
      const response = await fetch('https://dog.ceo/api/breeds/image/random');
      if (!response.ok) throw new Error('Failed to fetch dog data');
      
      const data = await response.json();
      
      if (data.status === "success") {
        currentDogUrl = data.message;
        
        // Parse breed name from URL
        const parts = currentDogUrl.split('/');
        const breedIndex = parts.indexOf('breeds') + 1;
        let breedName = (breedIndex > 0 && parts.length > breedIndex) ? parts[breedIndex] : "";
        
        if (breedName) {
          breedName = breedName.split('-').reverse().join(' ');
          dogBreed.textContent = breedName;
        } else {
          dogBreed.textContent = "Unknown Breed";
        }

        dogImage.onerror = () => {
          console.error('Image failed to load in UI.');
        };
        
        // Set src and IMMEDIATELY show UI (so user isn't blocked waiting for a large image file to download)
        dogImage.src = currentDogUrl;
        
        hideLoadingAndShowResult('dog-display', 'dog-result');
        copyDogUrlBtn.disabled = false;
      } else {
        throw new Error('API returned an error');
      }
    } catch (error) {
      console.error("Dog fetch error:", error);
      showError('dog-display', error.message || 'Network error occurred. Please try again.');
    }
  });

  copyDogUrlBtn.addEventListener('click', async () => {
    if (!currentDogUrl) return;
    try {
      await navigator.clipboard.writeText(currentDogUrl);
      showToast("Image URL copied to clipboard!");
    } catch (err) {
      showToast("Failed to copy URL");
    }
  });


  // ---- API 2: JOKE GENERATOR ----
  const getJokeBtn = document.getElementById('get-joke-btn');
  const nextJokeBtn = document.getElementById('next-joke-btn');
  const revealPunchlineBtn = document.getElementById('reveal-punchline-btn');
  const jokeSetup = document.getElementById('joke-setup');
  const jokePunchline = document.getElementById('joke-punchline');

  const fetchJoke = async () => {
    showLoading('joke-display', 'joke-placeholder', 'joke-result');
    getJokeBtn.style.display = 'none';
    nextJokeBtn.style.display = 'flex';
    nextJokeBtn.disabled = true;

    // Reset punchline state
    jokePunchline.classList.remove('revealed');
    revealPunchlineBtn.classList.remove('hidden');

    try {
      // Calling the Official Joke API
      const response = await fetch('https://official-joke-api.appspot.com/random_joke');
      if (!response.ok) throw new Error('Failed to fetch joke');
      
      const data = await response.json();
      
      jokeSetup.textContent = data.setup;
      jokePunchline.textContent = data.punchline;

      hideLoadingAndShowResult('joke-display', 'joke-result');
      nextJokeBtn.disabled = false;
    } catch (error) {
      console.error("Joke fetch error:", error);
      showError('joke-display', error.message || 'Failed to get a joke. Please try again.');
      nextJokeBtn.disabled = false;
    }
  };

  getJokeBtn.addEventListener('click', fetchJoke);
  nextJokeBtn.addEventListener('click', fetchJoke);

  revealPunchlineBtn.addEventListener('click', () => {
    jokePunchline.classList.add('revealed');
    revealPunchlineBtn.classList.add('hidden');
  });


  // ---- API 3: RANDOM USER PROFILE ----
  const getUserBtn = document.getElementById('get-user-btn');
  const userPic = document.getElementById('user-pic');
  const userName = document.getElementById('user-name');
  const userEmail = document.getElementById('user-email');
  const userCountry = document.getElementById('user-country');
  const userPhone = document.getElementById('user-phone');
  const userAge = document.getElementById('user-age');

  getUserBtn.addEventListener('click', async () => {
    showLoading('user-display', 'user-placeholder', 'profile-card');
    
    try {
      // Calling Random User API
      const response = await fetch('https://randomuser.me/api/');
      if (!response.ok) throw new Error('Failed to fetch user profile');
      
      const data = await response.json();
      const user = data.results[0];

      // Instantly load text details
      userName.textContent = `${user.name.first} ${user.name.last}`;
      userEmail.textContent = user.email;
      userCountry.textContent = `${user.location.city}, ${user.location.country}`;
      userPhone.textContent = user.phone;
      userAge.textContent = `${user.dob.age} years old`;

      // Let image load natively
      userPic.onerror = () => { console.error('Profile picture failed to load natively'); };
      userPic.src = user.picture.large;
      
      // Hide loader instantly
      hideLoadingAndShowResult('user-display', 'profile-card');

    } catch (error) {
      console.error("User fetch error:", error);
      showError('user-display', error.message || 'Failed to generate user. Please try again.');
    }
  });

  // ---- API 4: JSONPLACEHOLDER ----
  const getJpBtn = document.getElementById('get-jp-btn');
  const jpTitle = document.getElementById('jp-title');
  const jpBody = document.getElementById('jp-body');

  getJpBtn.addEventListener('click', async () => {
    showLoading('jp-display', 'jp-placeholder', 'jp-result');
    getJpBtn.disabled = true;

    try {
      // Calling JSONPlaceholder API for a random post (1 to 100)
      const randomPostId = Math.floor(Math.random() * 100) + 1;
      const response = await fetch(`https://jsonplaceholder.typicode.com/posts/${randomPostId}`);
      if (!response.ok) throw new Error('Failed to fetch post');
      
      const data = await response.json();
      
      jpTitle.textContent = data.title;
      jpBody.textContent = data.body;
      
      hideLoadingAndShowResult('jp-display', 'jp-result');
    } catch (error) {
      console.error("JSONPlaceholder fetch error:", error);
      showError('jp-display', error.message || 'Network error occurred. Please try again.');
    } finally {
      getJpBtn.disabled = false;
    }
  });

});
