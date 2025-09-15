const form = document.getElementById("form");
const submitButton = document.getElementById("submit-button");
const cancelButton = document.getElementById("cancel-button");
const messageDiv = document.getElementById("message");

// Show filename when selected
document.querySelectorAll(".file-input").forEach(input => {
    input.addEventListener("change", () => {
        const display = input.closest(".file-label").querySelector(".file-name");
        display.textContent = input.files.length > 0 ? input.files[0].name : "No file selected";
    });
});

// Reset form + filenames
cancelButton.addEventListener("click", () => {
    form.reset();
    document.querySelectorAll(".file-name").forEach(el => el.textContent = "No file selected");
    messageDiv.style.display = "none";
});

// Convert file to base64 object
async function uploadFile(file) {
    return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = e => {
            const data = e.target.result.split(",");
            resolve({
                fileName: file.name,
                mimeType: data[0].match(/:(\w.+);/)[1],
                data: data[1],
            });
        };
        fr.onerror = reject;
        fr.readAsDataURL(file);
    });
}

// Submit handler
form.addEventListener("submit", async e => {
    e.preventDefault();
    messageDiv.textContent = "Submitting...";
    messageDiv.style.display = "block";
    messageDiv.style.backgroundColor = "beige";
    messageDiv.style.color = "black";
    submitButton.disabled = true;
    submitButton.classList.add("is-loading");

    try {
        const formData = new FormData(form);
        const formDataObj = {};

        // Copy text fields
        for (let [key, value] of formData.entries()) {
            if (value instanceof File && value.size === 0) continue; // skip empty file
            formDataObj[key] = value;
        }

        // Handle all files
        formDataObj.files = [];
        for (let i = 1; i <= 9; i++) {
            const input = document.getElementById(`fileInput${i}`);
            if (input && input.files.length > 0) {
                const fileObj = await uploadFile(input.files[0]);
                fileObj.fieldName = `file${i}`;
                formDataObj.files.push(fileObj);
            }
        }

        // Send to Apps Script
        const scriptURL = "https://script.google.com/macros/s/AKfycbwjOWX6wnUK2ZR9ISPzUtzNVCqoH58_NuO57eYZcX_4UAvqtmjNYrsN4BTo--Klb4YE/exec";
        const response = await fetch(scriptURL, {
            method: "POST",
            body: JSON.stringify(formDataObj),
            headers: { "Content-Type": "text/plain;charset=utf-8" },
        });

        const data = await response.json();
        if (data.status === "success") {
            messageDiv.textContent = data.message || "Data submitted successfully!";
            messageDiv.style.backgroundColor = "#48c78e";
            messageDiv.style.color = "white";
            form.reset();
            document.querySelectorAll(".file-name").forEach(el => el.textContent = "No file selected");
        } else {
            throw new Error(data.message || "Submission failed");
        }
    } catch (error) {
        console.error("Error:", error);
        messageDiv.textContent = "Error: " + error.message;
        messageDiv.style.backgroundColor = "#f14668";
        messageDiv.style.color = "white";
    } finally {
        submitButton.disabled = false;
        submitButton.classList.remove("is-loading");
        setTimeout(() => (messageDiv.style.display = "none"), 4000);
    }
});