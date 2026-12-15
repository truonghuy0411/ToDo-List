import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

export type Lang = "en" | "vi";

const DICTIONARY = {
    en: {
        // Brand & Auth
        tagline: "Your cheerful goldfish task companion",
        welcomeBack: "Welcome back",
        createPond: "Create your pond",
        loginSubtitle: "Sign in to swim through today's tasks.",
        registerSubtitle: "Set up your personal GoldieDo workspace.",
        username: "Username",
        email: "Email",
        emailOrUsername: "Email / Username",
        emailOrUsernamePlaceholder: "name@example.com or truonghuy",
        password: "Password",
        signIn: "Sign in",
        createAccount: "Create account",
        noAccount: "Don't have an account?",
        haveAccount: "Already have an account?",
        signUp: "Sign up",
        signOut: "Sign out",
        orContinueWith: "or",
        wakingServer: "Waking up the server (first visit after idle takes ~30–50s)...",

        // Sidebar & Views
        workspace: "Workspace",
        views: "Views",
        allTasks: "All Tasks",
        today: "Today",
        upcoming: "Upcoming",
        overdue: "Overdue",
        completed: "Completed",
        list: "List",
        kanban: "Kanban",
        calendar: "Calendar",
        gantt: "Gantt",
        collapseSidebar: "Collapse sidebar",
        expandSidebar: "Expand sidebar",

        // Focus Timer & Immersive Focus Mode
        focus: "Focus",
        break: "Break",
        startTimer: "Start timer",
        pauseTimer: "Pause timer",
        resetTimer: "Reset timer",
        enterFocusMode: "Enter Focus Mode",
        focusSessionTitle: "Deep Focus",
        breakSessionTitle: "Relax & Recharge",
        focusSessionSub: "Stay present. Notifications & distractions are locked away.",
        breakSessionSub: "Great job! Stretch, hydrate, and rest your eyes for 5 minutes.",
        focusGoalPlaceholder: "What are you focusing on? (optional)",
        pause: "Pause",
        resume: "Resume",
        skipToBreak: "Take 5m break",
        startNextFocus: "Start 25m focus",
        exitFocus: "Exit Focus",
        soundscapesTitle: "Ambient Sounds",
        soundscapesSub: "Mix calm music & nature sounds",
        soundGroupMusic: "Focus Music",
        soundGroupNature: "Nature Sounds",
        soundLofiName: "Lo-Fi Study Beats",
        soundLofiDesc: "Warm chill beats & soft Rhodes",
        soundAcousticName: "Acoustic Flow",
        soundAcousticDesc: "Gentle rhythmic fingerpicked pluck",
        soundPianoName: "Soft Piano",
        soundPianoDesc: "Calm felt-piano melody & rhythm",
        soundMusicName: "Calm Valley",
        soundMusicDesc: "Soft ambient chords for deep focus",
        soundRainName: "Rain",
        soundRainDesc: "Gentle rainfall",
        soundForestName: "Forest",
        soundForestDesc: "Birds chirping in the forest",
        soundOceanName: "Ocean Waves",
        soundOceanDesc: "Calming ocean waves",
        soundThunderName: "Thunderstorm",
        soundThunderDesc: "Thunder and heavy rain",
        soundCampfireName: "Campfire",
        soundCampfireDesc: "Crackling campfire",
        soundWindName: "Wind",
        soundWindDesc: "Gentle wind through trees",
        soundStreamName: "Stream",
        soundStreamDesc: "Babbling brook",

        // Goldie Mascot
        goldieName: "Goldie",
        angryGoldie: "Angry Goldie",
        goldieFreshBowl: "Fresh bowl! Add your first task.",
        goldieAllCaughtUp: "All caught up! Goldie is swimming happy.",
        goldieQuips: [
            "Blub blub! One small task at a time.",
            "You've got this! Goldie believes in you.",
            "Keep swimming — momentum beats perfection!",
            "Take a sip of water and crush the next task!",
            "Goldie sends lucky bubbles your way!",
            "Short focus sprints make big goals tiny.",
        ],

        // TaskBoard toolbar & form
        quick: "Quick",
        searchPlaceholder: "Search tasks... (/)",
        sortNewest: "Newest first",
        sortDueSoonest: "Due soonest",
        sortPriorityHigh: "Priority: High → Low",
        filterAll: "All",
        statusTodo: "To do",
        statusInProgress: "In progress",
        statusDone: "Done",
        priorityLow: "Low",
        priorityMedium: "Medium",
        priorityHigh: "High",
        addTaskPlaceholder: "Add a new task... (Press N)",
        addButton: "Add",
        descriptionPlaceholder: "Description (optional)",
        dueLabel: "Due:",
        noDeadline: "No deadline",
        clear: "Clear",
        quickSet: "Quick set:",
        sharedBadge: "Shared",
        createdPrefix: "Created",
        duePrefix: "Due",
        doubleClickRename: "Double-click to rename",

        // Toasts & Confirm
        toastPondOn: "Aquarium background on",
        toastPondOff: "Zen focus mode on",
        toastTaskCompleted: "Task completed!",
        toastAllTodayDone: "All Today tasks completed! Goldie is proud!",
        toastTaskRenamed: "Task renamed",
        toastTaskDeleted: "Task deleted",
        toastFocusDone: "Focus session complete! Time for a short break.",
        toastBreakDone: "Break over! Ready to swim back in?",
        deleteTaskTitle: "Delete task?",
        deleteTaskConfirm: "Delete",
        cancel: "Cancel",
        dropTaskHere: "Drop a task here",

        // Empty States
        emptyAllTitle: "Your pond is crystal clear!",
        emptyAllSub: "Add your first task and Goldie will keep you right on track.",
        emptyTodayTitle: "Nothing due today!",
        emptyTodaySub: "Enjoy the calm water, or plan something ahead for later.",
        emptyUpcomingTitle: "No upcoming deadlines",
        emptyUpcomingSub: "Tasks with a future due date will swim into this view.",
        emptyOverdueTitle: "Zero overdue tasks!",
        emptyOverdueSub: "Goldie is thrilled — you're completely caught up.",
        emptyCompletedTitle: "No completed tasks yet",
        emptyCompletedSub: "Check off a task to watch Goldie celebrate with bubbles!",
        emptySearchTitle: "No matching tasks found",
        emptySearchSub: "Try adjusting your search keywords or status filter.",
        clearFilters: "Clear filters",
        addATask: "Add a task",

        // Command Palette & Shortcuts
        commandPlaceholder: "Search tasks, switch views, or run a command...",
        noCommandMatch: "No matching tasks or commands found.",
        groupActions: "Actions",
        groupViews: "Views",
        groupTasks: "Tasks",
        cmdNewTask: "Create a new task",
        cmdLightMode: "Switch to Light Mode",
        cmdDarkMode: "Switch to Dark Mode",
        cmdHidePond: "Hide Aquarium Pond",
        cmdShowPond: "Show Aquarium Pond",
        cmdMuteSound: "Mute Bubble Sounds",
        cmdEnableSound: "Enable Bubble Sounds",
        cmdSwitchList: "Switch to List View",
        cmdSwitchKanban: "Switch to Kanban Board",
        cmdSwitchCalendar: "Switch to Calendar View",
        cmdSwitchGantt: "Switch to Gantt Timeline",
        cmdFilterToday: "Filter: Today's Tasks",
        cmdFilterCompleted: "Filter: Completed Tasks",
        cmdNavigate: "navigate",
        cmdSelect: "select",
        keyboardShortcuts: "Keyboard Shortcuts",
        scCommandPalette: "Quick command palette",
        scNewTask: "New task",
        scSearch: "Search tasks",
        scListView: "List view",
        scKanbanView: "Kanban view",
        scCalendarView: "Calendar view",
        scGanttView: "Gantt view",
        scToggleShortcuts: "Toggle shortcuts",
        scClose: "Close drawer / modal",
    },
    vi: {
        // Brand & Auth
        tagline: "Trợ lý cá vàng nhắc việc siêu đáng yêu",
        welcomeBack: "Chào mừng trở lại",
        createPond: "Tạo hồ cá của bạn",
        loginSubtitle: "Đăng nhập để bắt đầu xử lý công việc hôm nay.",
        registerSubtitle: "Tạo không gian làm việc GoldieDo cho riêng bạn.",
        username: "Tên người dùng",
        email: "Email",
        emailOrUsername: "Email / Tên đăng nhập",
        emailOrUsernamePlaceholder: "name@example.com hoặc truonghuy",
        password: "Mật khẩu",
        signIn: "Đăng nhập",
        createAccount: "Tạo tài khoản",
        noAccount: "Chưa có tài khoản?",
        haveAccount: "Đã có tài khoản?",
        signUp: "Đăng ký",
        signOut: "Đăng xuất",
        orContinueWith: "hoặc",
        wakingServer: "Đang đánh thức server (lần đầu mở sau khi nghỉ mất ~30–50s)...",

        // Sidebar & Views
        workspace: "Không gian",
        views: "Chế độ xem",
        allTasks: "Tất cả việc",
        today: "Hôm nay",
        upcoming: "Sắp tới",
        overdue: "Quá hạn",
        completed: "Đã xong",
        list: "Danh sách",
        kanban: "Kanban",
        calendar: "Lịch",
        gantt: "Tiến độ",
        collapseSidebar: "Thu gọn thanh bên",
        expandSidebar: "Mở rộng thanh bên",

        // Focus Timer & Immersive Focus Mode
        focus: "Tập trung",
        break: "Nghỉ ngắn",
        startTimer: "Bắt đầu đếm giờ",
        pauseTimer: "Tạm dừng",
        resetTimer: "Đặt lại",
        enterFocusMode: "Bật chế độ Tập trung",
        focusSessionTitle: "Đang tập trung cao độ",
        breakSessionTitle: "Thư giãn & Nạp năng lượng",
        focusSessionSub: "Mọi thao tác trên app đã tạm khóa để bạn tập trung tuyệt đối.",
        breakSessionSub: "Tuyệt vời! Hãy vươn vai, uống nước và thả lỏng mắt trong 5 phút.",
        focusGoalPlaceholder: "Bạn đang tập trung làm gì? (tùy chọn)",
        pause: "Tạm dừng",
        resume: "Tiếp tục",
        skipToBreak: "Nghỉ 5 phút",
        startNextFocus: "Tập trung 25 phút",
        exitFocus: "Hủy tập trung",
        soundscapesTitle: "Âm thanh nền",
        soundscapesSub: "Phối nhạc nhẹ & âm thanh thiên nhiên",
        soundGroupMusic: "Nhạc nền tập trung",
        soundGroupNature: "Âm thanh thiên nhiên",
        soundLofiName: "Lo-Fi Chill Beats",
        soundLofiDesc: "Nhịp lo-fi nhẹ nhàng & đàn Rhodes ấm",
        soundAcousticName: "Acoustic Nhịp Nhàng",
        soundAcousticDesc: "Tiếng gảy dây êm ái có tiết tấu",
        soundPianoName: "Piano Dịu Êm",
        soundPianoDesc: "Giai điệu piano nhẹ nhàng thư thái",
        soundMusicName: "Nhạc Thiền Tĩnh",
        soundMusicDesc: "Hợp âm đệm nhẹ giúp tĩnh tâm sâu",
        soundRainName: "Mưa rơi",
        soundRainDesc: "Tiếng mưa rơi êm ái",
        soundForestName: "Rừng xanh",
        soundForestDesc: "Tiếng chim hót trong rừng",
        soundOceanName: "Sóng biển",
        soundOceanDesc: "Tiếng sóng biển vỗ dịu êm",
        soundThunderName: "Mưa giông",
        soundThunderDesc: "Mưa lớn kèm tiếng sấm xa",
        soundCampfireName: "Lửa trại",
        soundCampfireDesc: "Tiếng củi cháy tí tách ấm áp",
        soundWindName: "Gió nhẹ",
        soundWindDesc: "Tiếng gió thổi qua tán lá",
        soundStreamName: "Suối chảy",
        soundStreamDesc: "Tiếng suối róc rách thư giãn",

        // Goldie Mascot
        goldieName: "Goldie",
        angryGoldie: "Goldie đang giận",
        goldieFreshBowl: "Bể sạch tinh tươm! Thêm việc đầu tiên nhé.",
        goldieAllCaughtUp: "Xong hết rồi! Goldie đang bơi cực vui.",
        goldieQuips: [
            "Ùm bòm! Làm gọn từng việc nhỏ một nhé.",
            "Bạn làm được mà! Goldie tin tưởng bạn.",
            "Cứ bơi tiếp thôi — đều đặn quan trọng hơn hoàn hảo!",
            "Uống một ngụm nước rồi xử gọn việc tiếp theo nào!",
            "Goldie gửi bong bóng may mắn cho bạn nè!",
            "Tập trung 25 phút là mục tiêu lớn hóa nhỏ ngay.",
        ],

        // TaskBoard toolbar & form
        quick: "Lệnh",
        searchPlaceholder: "Tìm công việc... (/)",
        sortNewest: "Mới nhất trước",
        sortDueSoonest: "Gần hạn nhất",
        sortPriorityHigh: "Ưu tiên: Cao → Thấp",
        filterAll: "Tất cả",
        statusTodo: "Cần làm",
        statusInProgress: "Đang làm",
        statusDone: "Đã xong",
        priorityLow: "Thấp",
        priorityMedium: "Trung bình",
        priorityHigh: "Cao",
        addTaskPlaceholder: "Thêm công việc mới... (Nhấn N)",
        addButton: "Thêm",
        descriptionPlaceholder: "Mô tả thêm (không bắt buộc)",
        dueLabel: "Hạn:",
        noDeadline: "Vô thời hạn",
        clear: "Xóa",
        quickSet: "Chọn nhanh:",
        sharedBadge: "Chia sẻ",
        createdPrefix: "Tạo lúc",
        duePrefix: "Hạn",
        doubleClickRename: "Nhấp đúp để đổi tên",

        // Toasts & Confirm
        toastPondOn: "Đã bật nền bể cá",
        toastPondOff: "Đã bật chế độ Zen tối giản",
        toastTaskCompleted: "Đã hoàn thành công việc!",
        toastAllTodayDone: "Xong hết việc hôm nay rồi! Goldie tự hào quá!",
        toastTaskRenamed: "Đã đổi tên công việc",
        toastTaskDeleted: "Đã xóa công việc",
        toastFocusDone: "Hết phiên tập trung! Nghỉ ngơi chút nhé.",
        toastBreakDone: "Hết giờ nghỉ! Sẵn sàng quay lại chưa?",
        deleteTaskTitle: "Xóa công việc?",
        deleteTaskConfirm: "Xóa",
        cancel: "Hủy",
        dropTaskHere: "Kéo thả việc vào đây",

        // Empty States
        emptyAllTitle: "Bể cá đang trống trải quá!",
        emptyAllSub: "Thêm công việc đầu tiên để Goldie đồng hành cùng bạn nhé.",
        emptyTodayTitle: "Hôm nay không có hạn chót nào!",
        emptyTodaySub: "Thư giãn một chút hoặc lên kế hoạch trước cho ngày mai.",
        emptyUpcomingTitle: "Chưa có lịch hẹn sắp tới",
        emptyUpcomingSub: "Các việc có hạn trong tương lai sẽ xuất hiện tại đây.",
        emptyOverdueTitle: "Không có việc nào bị trễ hạn!",
        emptyOverdueSub: "Goldie mừng lắm — bạn quản lý thời gian cực đỉnh.",
        emptyCompletedTitle: "Chưa có việc nào hoàn thành",
        emptyCompletedSub: "Tick xong một việc để xem Goldie thả bong bóng ăn mừng!",
        emptySearchTitle: "Không tìm thấy công việc phù hợp",
        emptySearchSub: "Thử đổi từ khóa tìm kiếm hoặc xóa bộ lọc trạng thái.",
        clearFilters: "Xóa bộ lọc",
        addATask: "Thêm công việc",

        // Command Palette & Shortcuts
        commandPlaceholder: "Tìm việc, chuyển chế độ xem hoặc chạy lệnh nhanh...",
        noCommandMatch: "Không tìm thấy việc hoặc lệnh phù hợp.",
        groupActions: "Thao tác",
        groupViews: "Chế độ xem",
        groupTasks: "Công việc",
        cmdNewTask: "Tạo công việc mới",
        cmdLightMode: "Chuyển sang giao diện Sáng",
        cmdDarkMode: "Chuyển sang giao diện Tối",
        cmdHidePond: "Ẩn nền bể cá (Zen Mode)",
        cmdShowPond: "Hiện nền bể cá",
        cmdMuteSound: "Tắt âm thanh bong bóng",
        cmdEnableSound: "Bật âm thanh bong bóng",
        cmdSwitchList: "Chuyển sang Danh sách",
        cmdSwitchKanban: "Chuyển sang bảng Kanban",
        cmdSwitchCalendar: "Chuyển sang Lịch",
        cmdSwitchGantt: "Chuyển sang biểu đồ Gantt",
        cmdFilterToday: "Lọc: Việc hôm nay",
        cmdFilterCompleted: "Lọc: Việc đã xong",
        cmdNavigate: "di chuyển",
        cmdSelect: "chọn",
        keyboardShortcuts: "Phím tắt",
        scCommandPalette: "Mở bảng lệnh nhanh",
        scNewTask: "Tạo việc mới",
        scSearch: "Tìm kiếm việc",
        scListView: "Chế độ Danh sách",
        scKanbanView: "Chế độ Kanban",
        scCalendarView: "Chế độ Lịch",
        scGanttView: "Chế độ Gantt",
        scToggleShortcuts: "Mở bảng phím tắt",
        scClose: "Đóng hộp thoại",
    },
} as const;

export type Translations = (typeof DICTIONARY)[Lang];

interface I18nContextValue {
    lang: Lang;
    t: Translations;
    toggleLang: () => void;
    setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
    const [lang, setLangState] = useState<Lang>(() => {
        const saved = localStorage.getItem("goldiedo_lang");
        return saved === "vi" || saved === "en" ? saved : "en";
    });

    useEffect(() => {
        localStorage.setItem("goldiedo_lang", lang);
        document.documentElement.lang = lang;
    }, [lang]);

    function setLang(next: Lang) {
        setLangState(next);
    }

    function toggleLang() {
        setLangState((prev) => (prev === "en" ? "vi" : "en"));
    }

    return (
        <I18nContext.Provider
            value={{
                lang,
                t: DICTIONARY[lang],
                toggleLang,
                setLang,
            }}
        >
            {children}
        </I18nContext.Provider>
    );
}

export function useI18n(): I18nContextValue {
    const ctx = useContext(I18nContext);
    if (!ctx) {
        throw new Error("useI18n must be used within I18nProvider");
    }
    return ctx;
}
