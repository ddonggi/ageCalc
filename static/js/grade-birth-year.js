(() => {
    const stage = document.getElementById('school-stage');
    const grade = document.getElementById('school-grade');
    const notice = document.getElementById('grade-notice');

    function syncGrades() {
        const school = stage.selectedOptions[0];
        const max = Number(school.dataset.grades);
        const previous = grade.value;
        // Keep the placeholder at index zero and preserve valid selections.
        while (grade.options.length > max + 1) grade.remove(grade.options.length - 1);
        while (grade.options.length <= max) {
            const value = grade.options.length;
            grade.add(new Option(value + '학년', String(value)));
        }
        if (Number(previous) > max) {
            grade.value = '';
            notice.textContent = school.text + '는 1~' + max + '학년까지입니다. 학년을 다시 선택해 주세요.';
        }
    }

    stage.addEventListener('change', () => {
        notice.textContent = '';
        syncGrades();
    });
    grade.addEventListener('change', () => { notice.textContent = ''; });
    window.addEventListener('pageshow', syncGrades);
    syncGrades();
})();
