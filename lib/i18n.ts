export type Locale = "en" | "ru" | "uk";

export const SUPPORTED_LOCALES: Locale[] = ["en", "ru", "uk"];
export const LOCALE_COOKIE = "lang";

export function isLocale(value: unknown): value is Locale {
	return (
		typeof value === "string" &&
		(SUPPORTED_LOCALES as string[]).includes(value)
	);
}

/** Picks the UI locale from browser language preferences (e.g. navigator.languages). */
export function detectLocale(
	languages: Iterable<string> | string | undefined,
): Locale {
	const list =
		typeof languages === "string"
			? [languages]
			: languages
				? [...languages]
				: [];
	for (const lang of list) {
		const primary = lang.toLowerCase().split("-")[0];
		if (primary === "uk") return "uk";
		if (primary === "ru") return "ru";
		if (primary === "en") return "en";
	}
	return "en";
}

const en = {
	layout: {
		siteDescription:
			"The Pidgornyy/Sigayeva family tree — ancestors and descendants, photos, and family history.",
	},
	header: {
		wholeTree: "Whole tree",
		changes: "Changes",
		me: "Me",
		signOut: "Sign Out",
		language: "Language",
	},
	auth: {
		emailAddress: "Email address",
		signIn: "Sign in",
		sendLink: "Send sign-in link",
		checkEmail: "If this address can sign in, you will receive a link shortly. Open it in this same browser. Check your spam folder or contact an administrator if it does not arrive.",
		confirmLink: "Confirm sign-in",
		confirmLinkHint: "Continue to sign in with the link from your email.",
		invalidLink: "This link is invalid, has expired, or was opened in a different browser. Request a new one.",
		requestNewLink: "Request a new link",
		rateLimited: "Too many requests. Please try again later.",
		emailSubject: "Your Family Tree sign-in link",
		emailBody: "Open this link in the same browser where you requested it to sign in to Family Tree:\n\n{url}\n\nThe link expires in 15 minutes and can be used once. If you did not request it, ignore this email.",
		signInToContinue:
			"Sign in to continue to the Pidgornyy/Sigayeva family tree",
		genericError: "Something went wrong. Please try again.",
		placeholderEmail: "name@example.com",
	},
	common: {
		submit: "Submit",
		unknown: "unknown",
	},
	people: {
		searchPeople: "Search people…",
		noPeopleFound: "No people found",
		togglePeopleList: "Toggle people list",
	},
	home: {
		familyChart: "Family chart:",
		caption:
			"Ancestors above · {name} in the middle · descendants below. Drag to pan, scroll or use +/− to zoom. Click a person to recenter the chart on them.",
		more: "more",
	},
	person: {
		parents: "Parents",
		descendants: "Descendants",
		descendantsChart: "Descendants chart",
		children: "Children",
		noChildren: "No children recorded",
		comments: "Comments",
		about: "About {name}",
		history: "History",
		firstName: "First Name",
		middleName: "Middle Name",
		surname: "Surname",
		maidenName: "Maiden name",
		occupation: "Occupation",
		birthday: "Birthday",
		location: "Location",
		shortLocation: "Short location",
		email: "Email",
		deathday: "Deathday",
		deathReason: "Death reason",
		edited: "Edited",
		birthPlace: "Birth place",
		deathPlace: "Death place",
		comment: "Comment",
		alive: "Alive",
		father: "Father",
		mother: "Mother",
		sex: "Sex",
		male: "Male",
		female: "Female",
		yearsAgo: "[{value} years ago]",
		born: "born {date}",
		died: "died {date}",
		notFoundTitle: "Person not found",
		chartHint:
			"Drag to pan, scroll or use +/− to zoom. Click a person to open their page.",
		addFather: "Add father",
		addMother: "Add mother",
		editPerson: "Edit Person",
	},
	panes: {
		addSpouse: "Add Spouse",
		newSpouse: "New Spouse",
		selectSpouse: "Select spouse",
		newPersonAddSpouse: "New Person (+ add spouse)",
		addChildTo: "Add child to {parents}",
		newChildOf: "New child of {parents}",
		selectChild: "Select Child",
		addPerson: "Add Person",
		selectParent: "Select Parent",
		newParent: "New Parent",
		addComment: "Add Comment",
		commentBy: "Comment by:",
		nobody: "nobody",
		noSpouse: "No Spouse",
		unknownPartner: "Unknown partner",
	},
	forms: {
		emailAddress: "Email address",
		sexAssignedAtBirth: "Sex assigned at birth",
		dateOfBirth: "Date of birth ({date})",
		dateOfDeath: "Date of death",
	},
	photo: {
		dropToUpload: "Drop to upload photo",
		uploading: "Uploading…",
		uploadFailed: "Upload failed. Please try again.",
		onlyImages: "Only JPG, PNG or GIF images can be uploaded.",
		previousPhoto: "Previous photo",
		nextPhoto: "Next photo",
		goToPhoto: "Go to photo {n}",
		setAsDefault: "Set as default photo",
		defaultPhoto: "Default photo",
		noPhoto: "No photo",
		face: "Face",
		photoField: "Photo",
		uploadOrDrop: "Upload or drop a file right here",
		uploadedAnother: "Uploaded Successfully! Upload another?",
	},
	chart: {
		more: "> more",
		zoomIn: "Zoom in",
		zoomOut: "Zoom out",
	},
	tree: {
		metaTitle: "Whole tree",
		metaDescription:
			"The whole family tree — all people, couples, ancestors and descendants in one chart.",
		heading: "Whole family tree",
		hint: "All {count} people in one chart, fitted to screen. Drag to pan, scroll to zoom, click a person to open their page. Use “Center on me” to jump to yourself (highlighted in neon).",
		focalChart: "Focal chart",
		fitAll: "Fit all",
		centerOnMe: "Center on me",
	},
	changelog: {
		title: "Change log",
		headingForPerson: "Changes for {name}",
		latest: "Latest {count} recorded changes, newest first.",
		allChanges: "All changes",
		when: "When",
		who: "Who",
		person: "Person",
		change: "Change",
		oldToNew: "Old → New",
		noChanges: "No changes recorded yet.",
		unknown: "unknown",
		actions: {
			update: "Edited",
			add_person: "Added person",
			add_spouse: "Added spouse",
			add_child: "Added child",
			add_parent: "Added parent",
			add_comment: "Added comment",
			set_default_photo: "Changed default photo",
			photo_upload: "Uploaded photo",
		},
	},
	footer: {
		copyright:
			"© {year} Family Tree — Pidgornyy/Sigayeva family history",
		github: "GitHub ↗",
	},
	notFound: {
		metaTitle: "Page not found",
		title: "404 — Page not found",
		message: "The page you're looking for doesn't exist or has moved.",
		goHome: "Go to home",
	},
	metadata: {
		homeTitle: "Family chart",
		homeDescription:
			"Combined family chart — ancestors above and descendants below the selected person.",
	},
};

export type Messages = typeof en;

const ru: Messages = {
	layout: {
		siteDescription:
			"Семейное дерево Подгорных/Сигаевых — предки и потомки, фотографии и история семьи.",
	},
	header: {
		wholeTree: "Всё дерево",
		changes: "Изменения",
		me: "Я",
		signOut: "Выйти",
		language: "Язык",
	},
	auth: {
		emailAddress: "Электронная почта",
		signIn: "Войти",
		sendLink: "Отправить ссылку для входа",
		checkEmail: "Если этот адрес может использоваться для входа, вам придёт ссылка. Откройте её в том же браузере. Проверьте папку «Спам» или обратитесь к администратору, если письма нет.",
		confirmLink: "Подтвердить вход",
		confirmLinkHint: "Продолжите вход по ссылке из письма.",
		invalidLink: "Ссылка недействительна, срок её действия истёк или она открыта в другом браузере. Запросите новую.",
		requestNewLink: "Запросить новую ссылку",
		rateLimited: "Слишком много запросов. Попробуйте позже.",
		emailSubject: "Ссылка для входа в Family Tree",
		emailBody: "Откройте ссылку в том же браузере, где вы её запросили, чтобы войти в Family Tree:\n\n{url}\n\nСсылка действует 15 минут и может быть использована один раз. Если вы её не запрашивали, проигнорируйте это письмо.",
		signInToContinue: "Войдите, чтобы продолжить к семейному дереву Подгорных/Сигаевых",
		genericError: "Что-то пошло не так. Попробуйте ещё раз.",
		placeholderEmail: "name@example.com",
	},
	common: {
		submit: "Сохранить",
		unknown: "неизвестно",
	},
	people: {
		searchPeople: "Поиск людей…",
		noPeopleFound: "Люди не найдены",
		togglePeopleList: "Список людей",
	},
	home: {
		familyChart: "Семейная схема:",
		caption:
			"Предки сверху · {name} в центре · потомки снизу. Тяните для перемещения, прокручивайте или используйте +/− для масштаба. Нажмите на человека, чтобы центрировать схему на нём.",
		more: "подробнее",
	},
	person: {
		parents: "Родители",
		descendants: "Потомки",
		descendantsChart: "Схема потомков",
		children: "Дети",
		noChildren: "Дети не указаны",
		comments: "Комментарии",
		about: "О {name}",
		history: "История",
		firstName: "Имя",
		middleName: "Отчество",
		surname: "Фамилия",
		maidenName: "Девичья фамилия",
		occupation: "Род занятий",
		birthday: "Дата рождения",
		location: "Место жительства",
		shortLocation: "Короткий адрес",
		email: "Электронная почта",
		deathday: "Дата смерти",
		deathReason: "Причина смерти",
		edited: "Изменено",
		birthPlace: "Место рождения",
		deathPlace: "Место смерти",
		comment: "Комментарий",
		alive: "Жив",
		father: "Отец",
		mother: "Мать",
		sex: "Пол",
		male: "Мужчина",
		female: "Женщина",
		yearsAgo: "[{value} лет назад]",
		born: "родился {date}",
		died: "умер {date}",
		notFoundTitle: "Человек не найден",
		chartHint:
			"Тяните для перемещения, прокручивайте или используйте +/− для масштаба. Нажмите на человека, чтобы открыть его страницу.",
		addFather: "Добавить отца",
		addMother: "Добавить мать",
		editPerson: "Редактировать",
	},
	panes: {
		addSpouse: "Добавить партнёра",
		newSpouse: "Новый партнёр",
		selectSpouse: "Выберите партнёра",
		newPersonAddSpouse: "Новый человек (+ добавить партнёра)",
		addChildTo: "Добавить ребёнка: {parents}",
		newChildOf: "Новый ребёнок: {parents}",
		selectChild: "Выберите ребёнка",
		addPerson: "Добавить человека",
		selectParent: "Выберите родителя",
		newParent: "Новый родитель",
		addComment: "Добавить комментарий",
		commentBy: "Комментарий от:",
		nobody: "никто",
		noSpouse: "Нет супруга",
		unknownPartner: "Неизвестный партнёр",
	},
	forms: {
		emailAddress: "Адрес электронной почты",
		sexAssignedAtBirth: "Пол при рождении",
		dateOfBirth: "Дата рождения ({date})",
		dateOfDeath: "Дата смерти",
	},
	photo: {
		dropToUpload: "Отпустите, чтобы загрузить фото",
		uploading: "Загрузка…",
		uploadFailed: "Не удалось загрузить. Попробуйте ещё раз.",
		onlyImages: "Можно загружать только изображения JPG, PNG или GIF.",
		previousPhoto: "Предыдущее фото",
		nextPhoto: "Следующее фото",
		goToPhoto: "Перейти к фото {n}",
		setAsDefault: "Сделать фото основным",
		defaultPhoto: "Фото по умолчанию",
		noPhoto: "Нет фото",
		face: "Фото",
		photoField: "Фото",
		uploadOrDrop: "Загрузите или перетащите файл сюда",
		uploadedAnother: "Успешно загружено! Загрузить ещё?",
	},
	chart: {
		more: "> подробнее",
		zoomIn: "Увеличить",
		zoomOut: "Уменьшить",
	},
	tree: {
		metaTitle: "Всё дерево",
		metaDescription:
			"Всё семейное дерево — все люди, пары, предки и потомки на одной схеме.",
		heading: "Всё семейное древо",
		hint: "Все {count} человек на одной схеме, вписаны в экран. Тяните для перемещения, прокручивайте для масштаба, нажмите на человека, чтобы открыть его страницу. «Центр на мне» — перейти к себе (подсвечено неоном).",
		focalChart: "Схема по человеку",
		fitAll: "Вписать всё",
		centerOnMe: "Центр на мне",
	},
	changelog: {
		title: "Журнал изменений",
		headingForPerson: "Изменения: {name}",
		latest: "Последние {count} изменений, сначала новые.",
		allChanges: "Все изменения",
		when: "Когда",
		who: "Кто",
		person: "Человек",
		change: "Изменение",
		oldToNew: "Было → Стало",
		noChanges: "Изменений пока нет.",
		unknown: "неизвестно",
		actions: {
			update: "Изменено",
			add_person: "Добавлен человек",
			add_spouse: "Добавлен партнёр",
			add_child: "Добавлен ребёнок",
			add_parent: "Добавлен родитель",
			add_comment: "Добавлен комментарий",
			set_default_photo: "Сменено фото по умолчанию",
			photo_upload: "Загружено фото",
		},
	},
	footer: {
		copyright:
			"© {year} Family Tree — история семьи Подгорных/Сигаевых",
		github: "GitHub ↗",
	},
	notFound: {
		metaTitle: "Страница не найдена",
		title: "404 — Страница не найдена",
		message: "Страница, которую вы ищете, не существует или была перемещена.",
		goHome: "На главную",
	},
	metadata: {
		homeTitle: "Семейная схема",
		homeDescription:
			"Общая схема семьи — предки сверху и потомки снизу от выбранного человека.",
	},
};

const uk: Messages = {
	layout: {
		siteDescription:
			"Родинне дерево Підгорних/Сигаєвих — предки та нащадки, фотографії та історія родини.",
	},
	header: {
		wholeTree: "Усе дерево",
		changes: "Зміни",
		me: "Я",
		signOut: "Вийти",
		language: "Мова",
	},
	auth: {
		emailAddress: "Електронна пошта",
		signIn: "Увійти",
		sendLink: "Надіслати посилання для входу",
		checkEmail: "Якщо ця адреса може використовуватися для входу, ви отримаєте посилання. Відкрийте його в тому самому браузері. Перевірте папку «Спам» або зверніться до адміністратора, якщо лист не надійшов.",
		confirmLink: "Підтвердити вхід",
		confirmLinkHint: "Продовжте вхід за посиланням із листа.",
		invalidLink: "Посилання недійсне, термін його дії минув або його відкрито в іншому браузері. Запитайте нове.",
		requestNewLink: "Запитати нове посилання",
		rateLimited: "Забагато запитів. Спробуйте пізніше.",
		emailSubject: "Посилання для входу в Family Tree",
		emailBody: "Відкрийте посилання в тому самому браузері, де ви його запитали, щоб увійти в Family Tree:\n\n{url}\n\nПосилання діє 15 хвилин і може бути використане один раз. Якщо ви його не запитували, проігноруйте цей лист.",
		signInToContinue: "Увійдіть, щоб продовжити до родинного дерева Підгорних/Сигаєвих",
		genericError: "Щось пішло не так. Спробуйте ще раз.",
		placeholderEmail: "name@example.com",
	},
	common: {
		submit: "Зберегти",
		unknown: "невідомо",
	},
	people: {
		searchPeople: "Пошук людей…",
		noPeopleFound: "Людей не знайдено",
		togglePeopleList: "Список людей",
	},
	home: {
		familyChart: "Родинна схема:",
		caption:
			"Предки зверху · {name} у центрі · нащадки знизу. Тягніть для переміщення, прокручуйте або використовуйте +/− для масштабу. Натисніть на людину, щоб центрувати схему на ній.",
		more: "детальніше",
	},
	person: {
		parents: "Батьки",
		descendants: "Нащадки",
		descendantsChart: "Схема нащадків",
		children: "Діти",
		noChildren: "Діти не вказані",
		comments: "Коментарі",
		about: "Про {name}",
		history: "Історія",
		firstName: "Імʼя",
		middleName: "По батькові",
		surname: "Прізвище",
		maidenName: "Дівоче прізвище",
		occupation: "Рід занять",
		birthday: "Дата народження",
		location: "Місце проживання",
		shortLocation: "Коротка адреса",
		email: "Електронна пошта",
		deathday: "Дата смерті",
		deathReason: "Причина смерті",
		edited: "Змінено",
		birthPlace: "Місце народження",
		deathPlace: "Місце смерті",
		comment: "Коментар",
		alive: "Живий",
		father: "Батько",
		mother: "Мати",
		sex: "Стать",
		male: "Чоловік",
		female: "Жінка",
		yearsAgo: "[{value} років тому]",
		born: "народився {date}",
		died: "помер {date}",
		notFoundTitle: "Людину не знайдено",
		chartHint:
			"Тягніть для переміщення, прокручуйте або використовуйте +/− для масштабу. Натисніть на людину, щоб відкрити її сторінку.",
		addFather: "Додати батька",
		addMother: "Додати матір",
		editPerson: "Редагувати",
	},
	panes: {
		addSpouse: "Додати партнера",
		newSpouse: "Новий партнер",
		selectSpouse: "Оберіть партнера",
		newPersonAddSpouse: "Нова людина (+ додати партнера)",
		addChildTo: "Додати дитину: {parents}",
		newChildOf: "Нова дитина: {parents}",
		selectChild: "Оберіть дитину",
		addPerson: "Додати людину",
		selectParent: "Оберіть батьків",
		newParent: "Новий батько чи мати",
		addComment: "Додати коментар",
		commentBy: "Коментар від:",
		nobody: "ніхто",
		noSpouse: "Немає партнера",
		unknownPartner: "Невідомий партнер",
	},
	forms: {
		emailAddress: "Адреса електронної пошти",
		sexAssignedAtBirth: "Стать при народженні",
		dateOfBirth: "Дата народження ({date})",
		dateOfDeath: "Дата смерті",
	},
	photo: {
		dropToUpload: "Відпустіть, щоб завантажити фото",
		uploading: "Завантаження…",
		uploadFailed: "Не вдалося завантажити. Спробуйте ще раз.",
		onlyImages: "Можна завантажувати лише зображення JPG, PNG або GIF.",
		previousPhoto: "Попереднє фото",
		nextPhoto: "Наступне фото",
		goToPhoto: "Перейти до фото {n}",
		setAsDefault: "Зробити фото основним",
		defaultPhoto: "Фото за замовчуванням",
		noPhoto: "Немає фото",
		face: "Фото",
		photoField: "Фото",
		uploadOrDrop: "Завантажте або перетягніть файл сюди",
		uploadedAnother: "Успішно завантажено! Завантажити ще?",
	},
	chart: {
		more: "> детальніше",
		zoomIn: "Збільшити",
		zoomOut: "Зменшити",
	},
	tree: {
		metaTitle: "Усе дерево",
		metaDescription:
			"Усе родинне дерево — усі люди, пари, предки та нащадки на одній схемі.",
		heading: "Усе родинне дерево",
		hint: "Усі {count} людей на одній схемі, вміщені в екран. Тягніть для переміщення, прокручуйте для масштабу, натисніть на людину, щоб відкрити її сторінку. «Центр на мені» — перейти до себе (підсвічено неоном).",
		focalChart: "Схема за людиною",
		fitAll: "Вмістити все",
		centerOnMe: "Центр на мені",
	},
	changelog: {
		title: "Журнал змін",
		headingForPerson: "Зміни: {name}",
		latest: "Останні {count} змін, спочатку новіші.",
		allChanges: "Усі зміни",
		when: "Коли",
		who: "Хто",
		person: "Людина",
		change: "Зміна",
		oldToNew: "Було → Стало",
		noChanges: "Змін ще немає.",
		unknown: "невідомо",
		actions: {
			update: "Змінено",
			add_person: "Додано людину",
			add_spouse: "Додано партнера",
			add_child: "Додано дитину",
			add_parent: "Додано батьків",
			add_comment: "Додано коментар",
			set_default_photo: "Змінено фото за замовчуванням",
			photo_upload: "Завантажено фото",
		},
	},
	footer: {
		copyright:
			"© {year} Family Tree — історія родини Підгорних/Сигаєвих",
		github: "GitHub ↗",
	},
	notFound: {
		metaTitle: "Сторінку не знайдено",
		title: "404 — Сторінку не знайдено",
		message: "Сторінка, яку ви шукаєте, не існує або була переміщена.",
		goHome: "На головну",
	},
	metadata: {
		homeTitle: "Родинна схема",
		homeDescription:
			"Загальна схема родини — предки зверху та нащадки знизу від обраної людини.",
	},
};

export const messages: Record<Locale, Messages> = { en, ru, uk };

export type TranslateFn = (
	key: string,
	vars?: Record<string, string | number>,
) => string;

function lookup(dict: unknown, key: string): unknown {
	return key
		.split(".")
		.reduce<unknown>((o, k) => (o as Record<string, unknown> | null)?.[k], dict);
}

export function createTranslator(locale: Locale): TranslateFn {
	const dict = messages[locale] ?? messages.en;
	return (key, vars) => {
		const raw =
			lookup(dict, key) ?? lookup(messages.en, key) ?? key;
		if (typeof raw !== "string") return key;
		if (!vars) return raw;
		return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
			name in vars ? String(vars[name]) : `{${name}}`,
		);
	};
}
