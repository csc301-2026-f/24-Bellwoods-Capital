--
-- PostgreSQL database dump
--

-- Dumped from database version 14.6
-- Dumped by pg_dump version 14.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: auth_group; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_group (
    id integer NOT NULL,
    name character varying(150) NOT NULL
);


--
-- Name: auth_group_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auth_group_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auth_group_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auth_group_id_seq OWNED BY public.auth_group.id;


--
-- Name: auth_group_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_group_permissions (
    id integer NOT NULL,
    group_id integer NOT NULL,
    permission_id integer NOT NULL
);


--
-- Name: auth_group_permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auth_group_permissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auth_group_permissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auth_group_permissions_id_seq OWNED BY public.auth_group_permissions.id;


--
-- Name: auth_permission; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_permission (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    content_type_id integer NOT NULL,
    codename character varying(100) NOT NULL
);


--
-- Name: auth_permission_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auth_permission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: auth_permission_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auth_permission_id_seq OWNED BY public.auth_permission.id;


--
-- Name: authtoken_token; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.authtoken_token (
    key character varying(40) NOT NULL,
    created timestamp with time zone NOT NULL,
    user_id integer NOT NULL
);


--
-- Name: django_admin_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_admin_log (
    id integer NOT NULL,
    action_time timestamp with time zone NOT NULL,
    object_id text,
    object_repr character varying(200) NOT NULL,
    action_flag smallint NOT NULL,
    change_message text NOT NULL,
    content_type_id integer,
    user_id integer NOT NULL,
    CONSTRAINT django_admin_log_action_flag_check CHECK ((action_flag >= 0))
);


--
-- Name: django_admin_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.django_admin_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: django_admin_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.django_admin_log_id_seq OWNED BY public.django_admin_log.id;


--
-- Name: django_content_type; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_content_type (
    id integer NOT NULL,
    app_label character varying(100) NOT NULL,
    model character varying(100) NOT NULL
);


--
-- Name: django_content_type_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.django_content_type_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: django_content_type_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.django_content_type_id_seq OWNED BY public.django_content_type.id;


--
-- Name: django_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_migrations (
    id integer NOT NULL,
    app character varying(255) NOT NULL,
    name character varying(255) NOT NULL,
    applied timestamp with time zone NOT NULL
);


--
-- Name: django_migrations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.django_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: django_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.django_migrations_id_seq OWNED BY public.django_migrations.id;


--
-- Name: django_session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.django_session (
    session_key character varying(40) NOT NULL,
    session_data text NOT NULL,
    expire_date timestamp with time zone NOT NULL
);


--
-- Name: inbox_chat; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_chat (
    chat_id uuid NOT NULL,
    name text NOT NULL
);


--
-- Name: inbox_chat_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_chat_members (
    id integer NOT NULL,
    chat_id uuid NOT NULL,
    user_id integer NOT NULL
);


--
-- Name: inbox_chat_members_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.inbox_chat_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inbox_chat_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.inbox_chat_members_id_seq OWNED BY public.inbox_chat_members.id;


--
-- Name: inbox_message; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_message (
    m_id uuid NOT NULL,
    time_sent timestamp with time zone NOT NULL,
    content text NOT NULL,
    chat_id_id uuid NOT NULL,
    sender_id integer NOT NULL
);


--
-- Name: inbox_uuidtaggeditem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.inbox_uuidtaggeditem (
    id integer NOT NULL,
    object_id uuid NOT NULL,
    content_type_id integer NOT NULL,
    tag_id integer NOT NULL
);


--
-- Name: inbox_uuidtaggeditem_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.inbox_uuidtaggeditem_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inbox_uuidtaggeditem_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.inbox_uuidtaggeditem_id_seq OWNED BY public.inbox_uuidtaggeditem.id;


--
-- Name: journeys_journey; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journeys_journey (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text NOT NULL,
    media character varying(100) NOT NULL,
    video character varying(200) NOT NULL
);


--
-- Name: journeys_journey_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.journeys_journey_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: journeys_journey_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.journeys_journey_id_seq OWNED BY public.journeys_journey.id;


--
-- Name: journeys_journey_quests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journeys_journey_quests (
    id integer NOT NULL,
    "order" integer NOT NULL,
    journey_id integer NOT NULL,
    quest_id integer NOT NULL
);


--
-- Name: journeys_journey_quests_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.journeys_journey_quests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: journeys_journey_quests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.journeys_journey_quests_id_seq OWNED BY public.journeys_journey_quests.id;


--
-- Name: journeys_quest; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journeys_quest (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text NOT NULL,
    media character varying(100) NOT NULL,
    video character varying(200) NOT NULL,
    survey_question text,
    estimated_time integer,
    difficulty integer
);


--
-- Name: journeys_quest_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.journeys_quest_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: journeys_quest_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.journeys_quest_id_seq OWNED BY public.journeys_quest.id;


--
-- Name: journeys_submittedjourney; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journeys_submittedjourney (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text NOT NULL,
    approved boolean NOT NULL,
    media character varying(100) NOT NULL,
    email character varying(100) NOT NULL,
    user_name character varying(100) NOT NULL
);


--
-- Name: journeys_submittedjourney_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.journeys_submittedjourney_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: journeys_submittedjourney_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.journeys_submittedjourney_id_seq OWNED BY public.journeys_submittedjourney.id;


--
-- Name: journeys_submittedquest; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.journeys_submittedquest (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text NOT NULL,
    "order" integer,
    media character varying(100),
    survey_question text,
    approved boolean NOT NULL,
    email character varying(100) NOT NULL,
    user_name character varying(100) NOT NULL,
    journey_id integer
);


--
-- Name: journeys_submittedquest_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.journeys_submittedquest_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: journeys_submittedquest_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.journeys_submittedquest_id_seq OWNED BY public.journeys_submittedquest.id;


--
-- Name: progress_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.progress_progress (
    id integer NOT NULL,
    complete_time timestamp with time zone NOT NULL,
    progress integer NOT NULL,
    journey_id integer NOT NULL,
    quest_id integer NOT NULL,
    user_id integer NOT NULL
);


--
-- Name: progress_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.progress_progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: progress_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.progress_progress_id_seq OWNED BY public.progress_progress.id;


--
-- Name: progress_streaks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.progress_streaks (
    user_id integer NOT NULL,
    streak integer NOT NULL,
    last_logged timestamp with time zone
);


--
-- Name: questdata_questfeedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.questdata_questfeedback (
    id integer NOT NULL,
    answer text NOT NULL,
    quest_rating integer NOT NULL,
    feeling_rating integer NOT NULL,
    survey_answer text,
    submit_time timestamp with time zone NOT NULL,
    quest_id integer NOT NULL,
    user_id integer NOT NULL
);


--
-- Name: questdata_questfeedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.questdata_questfeedback_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: questdata_questfeedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.questdata_questfeedback_id_seq OWNED BY public.questdata_questfeedback.id;


--
-- Name: survey_survey; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.survey_survey (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text
);


--
-- Name: survey_survey_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.survey_survey_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: survey_survey_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.survey_survey_id_seq OWNED BY public.survey_survey.id;


--
-- Name: survey_survey_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.survey_survey_questions (
    id integer NOT NULL,
    survey_id integer NOT NULL,
    surveyquestion_id integer NOT NULL
);


--
-- Name: survey_survey_questions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.survey_survey_questions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: survey_survey_questions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.survey_survey_questions_id_seq OWNED BY public.survey_survey_questions.id;


--
-- Name: survey_surveyquestion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.survey_surveyquestion (
    id integer NOT NULL,
    question character varying(200) NOT NULL
);


--
-- Name: survey_surveyquestion_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.survey_surveyquestion_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: survey_surveyquestion_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.survey_surveyquestion_id_seq OWNED BY public.survey_surveyquestion.id;


--
-- Name: surveydata_surveyfeedback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.surveydata_surveyfeedback (
    id integer NOT NULL,
    user_id integer NOT NULL,
    survey_id integer NOT NULL,
    survey_question_id integer NOT NULL,
    survey_answer text,
    submit_time timestamp with time zone NOT NULL
);


--
-- Name: surveydata_surveyfeedback_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.surveydata_surveyfeedback_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: surveydata_surveyfeedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.surveydata_surveyfeedback_id_seq OWNED BY public.surveydata_surveyfeedback.id;


--
-- Name: taggit_tag; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.taggit_tag (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL
);


--
-- Name: taggit_tag_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.taggit_tag_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: taggit_tag_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.taggit_tag_id_seq OWNED BY public.taggit_tag.id;


--
-- Name: taggit_taggeditem; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.taggit_taggeditem (
    id integer NOT NULL,
    object_id integer NOT NULL,
    content_type_id integer NOT NULL,
    tag_id integer NOT NULL
);


--
-- Name: taggit_taggeditem_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.taggit_taggeditem_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: taggit_taggeditem_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.taggit_taggeditem_id_seq OWNED BY public.taggit_taggeditem.id;


--
-- Name: users_buddy_request; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_buddy_request (
    id integer NOT NULL,
    from_user_id integer NOT NULL,
    to_user_id integer NOT NULL
);


--
-- Name: users_buddy_request_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_buddy_request_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_buddy_request_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_buddy_request_id_seq OWNED BY public.users_buddy_request.id;


--
-- Name: users_user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_user (
    id integer NOT NULL,
    last_login timestamp with time zone,
    is_superuser boolean NOT NULL,
    first_name character varying(30) NOT NULL,
    last_name character varying(150) NOT NULL,
    is_staff boolean NOT NULL,
    is_active boolean NOT NULL,
    date_joined timestamp with time zone NOT NULL,
    username character varying(100) NOT NULL,
    email character varying(100) NOT NULL,
    password character varying(100) NOT NULL,
    expo_token text
);


--
-- Name: users_user_active_journeys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_user_active_journeys (
    id integer NOT NULL,
    user_id integer NOT NULL,
    journey_id integer NOT NULL
);


--
-- Name: users_user_active_journeys_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_active_journeys_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_active_journeys_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_active_journeys_id_seq OWNED BY public.users_user_active_journeys.id;


--
-- Name: users_user_buddy; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_user_buddy (
    id integer NOT NULL,
    from_user_id integer NOT NULL,
    to_user_id integer NOT NULL
);


--
-- Name: users_user_buddy_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_buddy_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_buddy_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_buddy_id_seq OWNED BY public.users_user_buddy.id;


--
-- Name: users_user_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_user_groups (
    id integer NOT NULL,
    user_id integer NOT NULL,
    group_id integer NOT NULL
);


--
-- Name: users_user_groups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_groups_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_groups_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_groups_id_seq OWNED BY public.users_user_groups.id;


--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users_user.id;


--
-- Name: users_user_user_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_user_user_permissions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    permission_id integer NOT NULL
);


--
-- Name: users_user_user_permissions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_user_permissions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_user_permissions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_user_permissions_id_seq OWNED BY public.users_user_user_permissions.id;


--
-- Name: users_usermeta; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users_usermeta (
    id integer NOT NULL,
    firstname text NOT NULL,
    lastname text NOT NULL,
    age integer NOT NULL,
    sex character varying(1) NOT NULL,
    pref_alert_time time without time zone NOT NULL,
    user_id integer NOT NULL
);


--
-- Name: users_usermeta_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_usermeta_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_usermeta_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_usermeta_id_seq OWNED BY public.users_usermeta.id;


--
-- Name: auth_group id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group ALTER COLUMN id SET DEFAULT nextval('public.auth_group_id_seq'::regclass);


--
-- Name: auth_group_permissions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions ALTER COLUMN id SET DEFAULT nextval('public.auth_group_permissions_id_seq'::regclass);


--
-- Name: auth_permission id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission ALTER COLUMN id SET DEFAULT nextval('public.auth_permission_id_seq'::regclass);


--
-- Name: django_admin_log id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log ALTER COLUMN id SET DEFAULT nextval('public.django_admin_log_id_seq'::regclass);


--
-- Name: django_content_type id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_content_type ALTER COLUMN id SET DEFAULT nextval('public.django_content_type_id_seq'::regclass);


--
-- Name: django_migrations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_migrations ALTER COLUMN id SET DEFAULT nextval('public.django_migrations_id_seq'::regclass);


--
-- Name: inbox_chat_members id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat_members ALTER COLUMN id SET DEFAULT nextval('public.inbox_chat_members_id_seq'::regclass);


--
-- Name: inbox_uuidtaggeditem id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_uuidtaggeditem ALTER COLUMN id SET DEFAULT nextval('public.inbox_uuidtaggeditem_id_seq'::regclass);


--
-- Name: journeys_journey id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey ALTER COLUMN id SET DEFAULT nextval('public.journeys_journey_id_seq'::regclass);


--
-- Name: journeys_journey_quests id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey_quests ALTER COLUMN id SET DEFAULT nextval('public.journeys_journey_quests_id_seq'::regclass);


--
-- Name: journeys_quest id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_quest ALTER COLUMN id SET DEFAULT nextval('public.journeys_quest_id_seq'::regclass);


--
-- Name: journeys_submittedjourney id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_submittedjourney ALTER COLUMN id SET DEFAULT nextval('public.journeys_submittedjourney_id_seq'::regclass);


--
-- Name: journeys_submittedquest id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_submittedquest ALTER COLUMN id SET DEFAULT nextval('public.journeys_submittedquest_id_seq'::regclass);


--
-- Name: progress_progress id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_progress ALTER COLUMN id SET DEFAULT nextval('public.progress_progress_id_seq'::regclass);


--
-- Name: questdata_questfeedback id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questdata_questfeedback ALTER COLUMN id SET DEFAULT nextval('public.questdata_questfeedback_id_seq'::regclass);


--
-- Name: survey_survey id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey ALTER COLUMN id SET DEFAULT nextval('public.survey_survey_id_seq'::regclass);


--
-- Name: survey_survey_questions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey_questions ALTER COLUMN id SET DEFAULT nextval('public.survey_survey_questions_id_seq'::regclass);


--
-- Name: survey_surveyquestion id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_surveyquestion ALTER COLUMN id SET DEFAULT nextval('public.survey_surveyquestion_id_seq'::regclass);


--
-- Name: surveydata_surveyfeedback id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback ALTER COLUMN id SET DEFAULT nextval('public.surveydata_surveyfeedback_id_seq'::regclass);


--
-- Name: taggit_tag id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_tag ALTER COLUMN id SET DEFAULT nextval('public.taggit_tag_id_seq'::regclass);


--
-- Name: taggit_taggeditem id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_taggeditem ALTER COLUMN id SET DEFAULT nextval('public.taggit_taggeditem_id_seq'::regclass);


--
-- Name: users_buddy_request id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_buddy_request ALTER COLUMN id SET DEFAULT nextval('public.users_buddy_request_id_seq'::regclass);


--
-- Name: users_user id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user ALTER COLUMN id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Name: users_user_active_journeys id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_active_journeys ALTER COLUMN id SET DEFAULT nextval('public.users_user_active_journeys_id_seq'::regclass);


--
-- Name: users_user_buddy id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_buddy ALTER COLUMN id SET DEFAULT nextval('public.users_user_buddy_id_seq'::regclass);


--
-- Name: users_user_groups id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_groups ALTER COLUMN id SET DEFAULT nextval('public.users_user_groups_id_seq'::regclass);


--
-- Name: users_user_user_permissions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_user_permissions ALTER COLUMN id SET DEFAULT nextval('public.users_user_user_permissions_id_seq'::regclass);


--
-- Name: users_usermeta id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_usermeta ALTER COLUMN id SET DEFAULT nextval('public.users_usermeta_id_seq'::regclass);


--
-- Data for Name: auth_group; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_group (id, name) FROM stdin;
\.


--
-- Data for Name: auth_group_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_group_permissions (id, group_id, permission_id) FROM stdin;
\.


--
-- Data for Name: auth_permission; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.auth_permission (id, name, content_type_id, codename) FROM stdin;
\.


--
-- Data for Name: authtoken_token; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.authtoken_token (key, created, user_id) FROM stdin;
58dafb42b721367e6d357f3dc8aa84f371e27c17	2022-12-08 07:34:01.633525-05	1
09aade31c9c98bdf580c675002b3ec40076b9fee	2022-12-08 08:59:14.886762-05	2
\.


--
-- Data for Name: django_admin_log; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_admin_log (id, action_time, object_id, object_repr, action_flag, change_message, content_type_id, user_id) FROM stdin;
1	2022-12-08 07:37:12.37525-05	1	Relationships and Social Interaction	1	[{"added": {}}]	27	1
2	2022-12-08 07:38:58.059482-05	2	mindfulness	1	[{"added": {}}]	28	1
3	2022-12-08 07:39:04.341295-05	3	self-care	1	[{"added": {}}]	28	1
4	2022-12-08 07:39:29.198601-05	3	self care	2	[{"changed": {"fields": ["Name"]}}]	28	1
5	2022-12-08 07:59:45.930121-05	1	Strike up a Conversation	1	[{"added": {}}]	30	1
6	2022-12-08 08:00:39.053138-05	2	Kindness: Through Giving	1	[{"added": {}}]	30	1
7	2022-12-08 08:01:32.43211-05	3	Being Alert to High Quality Connections	1	[{"added": {}}]	30	1
8	2022-12-08 08:01:50.085766-05	4	Remember a time You Felt Connected	1	[{"added": {}}]	30	1
9	2022-12-08 08:02:10.118611-05	5	Organize a Dinner	1	[{"added": {}}]	30	1
10	2022-12-08 08:02:32.120803-05	6	Sean Makes his Bed a Third Time	1	[{"added": {}}]	30	1
11	2022-12-08 08:02:51.524495-05	7	Sean Makes the Bed Again!	1	[{"added": {}}]	30	1
12	2022-12-08 08:03:12.632335-05	8	Make Your Bed	1	[{"added": {}}]	30	1
13	2022-12-08 08:03:31.87974-05	9	Take the other Person’s Perspective	1	[{"added": {}}]	30	1
14	2022-12-08 08:04:50.854096-05	10	Imagine you magically became someone else	1	[{"added": {}}]	30	1
15	2022-12-08 08:05:12.886863-05	11	Gratitude Letter	1	[{"added": {}}]	30	1
16	2022-12-08 08:05:29.602749-05	12	Create a List of Everything you’ve done so Far	1	[{"added": {}}]	30	1
17	2022-12-08 08:05:44.167725-05	13	Enjoy it While it Lasts	1	[{"added": {}}]	30	1
18	2022-12-08 08:05:47.80085-05	13	Enjoy it While it Lasts	2	[]	30	1
19	2022-12-08 08:06:01.703347-05	14	Imagine How Good Things Might Not Have Happened	1	[{"added": {}}]	30	1
20	2022-12-08 08:06:15.551514-05	15	Drink Water throughout the Day	1	[{"added": {}}]	30	1
21	2022-12-08 08:06:39.605469-05	16	Cracking the Egg	1	[{"added": {}}]	30	1
22	2022-12-08 08:06:59.308807-05	17	Start the Day Singing	1	[{"added": {}}]	30	1
23	2022-12-08 08:07:42.650408-05	18	Call a Good Friend	1	[{"added": {}}]	30	1
24	2022-12-08 08:07:56.524119-05	19	Ask Someone How They're Doing and Really Mean it	1	[{"added": {}}]	30	1
25	2022-12-08 08:08:12.438667-05	20	Savoring Walk	1	[{"added": {}}]	30	1
26	2022-12-08 08:08:35.669559-05	21	3 Good Things	1	[{"added": {}}]	30	1
27	2022-12-08 08:08:55.417575-05	22	Gratitude Journaling	1	[{"added": {}}]	30	1
28	2022-12-08 08:11:23.433909-05	1	Relationships and Social Interaction	2	[{"added": {"name": "journey quests", "object": "JourneyQuests object (1)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (2)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (3)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (4)"}}]	27	1
29	2022-12-08 08:11:30.542722-05	1	Relationships and Social Interaction	2	[]	27	1
30	2022-12-08 08:12:09.104352-05	1	Relationships and Social Interaction	2	[{"changed": {"fields": ["Tags"]}}]	27	1
31	2022-12-08 08:13:47.51076-05	2	Sean's Journey!	1	[{"added": {}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (5)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (6)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (7)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (8)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (9)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (10)"}}]	27	1
32	2022-12-08 08:14:03.765044-05	2	Sean's Journey!	2	[]	27	1
33	2022-12-08 08:15:44.182895-05	3	Empathy	1	[{"added": {}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (11)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (12)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (13)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (14)"}}]	27	1
34	2022-12-08 08:16:16.917385-05	3	Empathy	2	[]	27	1
35	2022-12-08 08:17:55.329188-05	4	Gratitude	1	[{"added": {}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (15)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (16)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (17)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (18)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (19)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (20)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (21)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (22)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (23)"}}]	27	1
36	2022-12-08 08:18:07.159609-05	4	Gratitude	2	[]	27	1
37	2022-12-08 08:22:33.102325-05	5	Welcome Journey	1	[{"added": {}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (24)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (25)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (26)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (27)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (28)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (29)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (30)"}}, {"added": {"name": "journey quests", "object": "JourneyQuests object (31)"}}]	27	1
38	2022-12-08 08:22:52.294854-05	5	Welcome Journey	2	[]	27	1
39	2022-12-08 08:26:19.344755-05	1	Welcome to our user interest survey! At Thrive, we aim to make this app as meaningful for our users as possible, and by filling out this survey you can help us steer your experience in the right direc	1	[{"added": {}}]	32	1
40	2022-12-08 08:26:25.842039-05	2	Welcome to our user interest survey! At Thrive, we aim to make this app as meaningful for our users as possible, and by filling out this survey you can help us steer your experience in the right direc	1	[{"added": {}}]	32	1
41	2022-12-08 08:27:39.61713-05	3	Would you be interested in learning more about gratitude techniques?	1	[{"added": {}}]	32	1
42	2022-12-08 08:27:45.181649-05	1	Interest Survey	1	[{"added": {}}]	31	1
43	2022-12-08 08:28:09.961776-05	4	What types of habits are you interested in building, if any?	1	[{"added": {}}]	32	1
44	2022-12-08 08:28:19.930664-05	5	Do you feel like you practice enough self care? Why or why not?	1	[{"added": {}}]	32	1
45	2022-12-08 08:28:33.411148-05	6	Finally, if you had to list them out, what are your interests while using this app? Please type your answer out as a list of words (ex. gratitude, selfcare, mindfulness)	1	[{"added": {}}]	32	1
46	2022-12-08 08:28:50.47435-05	7	How would you rate the overall difficulty of the Journeys and Quests you've accomplished?	1	[{"added": {}}]	32	1
47	2022-12-08 08:29:11.164103-05	1	Interest Survey	2	[{"changed": {"fields": ["Questions"]}}]	31	1
48	2022-12-08 08:29:31.863979-05	2	Welcome to our user interest survey! At Thrive, we aim to make this app as meaningful for our users as possible, and by filling out this survey you can help us steer your experience in the right direc	3		32	1
49	2022-12-08 08:29:43.718669-05	1	Interest Survey	2	[{"changed": {"fields": ["Questions"]}}]	31	1
50	2022-12-08 08:29:47.569602-05	1	Interest Survey	2	[]	31	1
\.


--
-- Data for Name: django_content_type; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_content_type (id, app_label, model) FROM stdin;
27	journeys	journey
28	taggit	tag
29	users	user
30	journeys	quest
31	survey	survey
32	survey	surveyquestion
\.


--
-- Data for Name: django_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_migrations (id, app, name, applied) FROM stdin;
1	contenttypes	0001_initial	2022-12-08 06:56:51.968676-05
2	taggit	0001_initial	2022-12-08 06:56:51.99468-05
3	taggit	0002_auto_20150616_2121	2022-12-08 06:56:52.032098-05
4	contenttypes	0002_remove_content_type_name	2022-12-08 06:56:52.047633-05
5	taggit	0003_taggeditem_add_unique_index	2022-12-08 06:56:52.059823-05
6	taggit	0004_alter_taggeditem_content_type_alter_taggeditem_tag	2022-12-08 06:56:52.097797-05
7	journeys	0001_initial	2022-12-08 06:56:52.158325-05
8	auth	0001_initial	2022-12-08 06:56:52.223904-05
9	auth	0002_alter_permission_name_max_length	2022-12-08 06:56:52.269488-05
10	auth	0003_alter_user_email_max_length	2022-12-08 06:56:52.278678-05
11	auth	0004_alter_user_username_opts	2022-12-08 06:56:52.28797-05
12	auth	0005_alter_user_last_login_null	2022-12-08 06:56:52.297932-05
13	auth	0006_require_contenttypes_0002	2022-12-08 06:56:52.303123-05
14	auth	0007_alter_validators_add_error_messages	2022-12-08 06:56:52.31336-05
15	auth	0008_alter_user_username_max_length	2022-12-08 06:56:52.323178-05
16	auth	0009_alter_user_last_name_max_length	2022-12-08 06:56:52.331909-05
17	auth	0010_alter_group_name_max_length	2022-12-08 06:56:52.343756-05
18	auth	0011_update_proxy_permissions	2022-12-08 06:56:52.358559-05
19	users	0001_initial	2022-12-08 06:56:52.446428-05
20	admin	0001_initial	2022-12-08 06:56:52.554333-05
21	admin	0002_logentry_remove_auto_add	2022-12-08 06:56:52.585022-05
22	admin	0003_logentry_add_action_flag_choices	2022-12-08 06:56:52.600852-05
23	authtoken	0001_initial	2022-12-08 06:56:52.62893-05
24	authtoken	0002_auto_20160226_1747	2022-12-08 06:56:52.709993-05
25	authtoken	0003_tokenproxy	2022-12-08 06:56:52.717962-05
26	inbox	0001_initial	2022-12-08 06:56:52.762653-05
27	inbox	0002_auto_20221208_1156	2022-12-08 06:56:52.876212-05
28	progress	0001_initial	2022-12-08 06:56:52.906503-05
29	progress	0002_auto_20221208_1156	2022-12-08 06:56:52.990633-05
30	questdata	0001_initial	2022-12-08 06:56:53.036101-05
31	questdata	0002_auto_20221208_1156	2022-12-08 06:56:53.089221-05
32	sessions	0001_initial	2022-12-08 06:56:53.108232-05
33	survey	0001_initial	2022-12-08 06:56:53.144527-05
\.


--
-- Data for Name: django_session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.django_session (session_key, session_data, expire_date) FROM stdin;
r7myy1ctxhihqmhs6qhytj3gif9lk5cv	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:34:16.54408-05
g9mb1mcjh5wnx7isv4r8oojk3r18goqb	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:35:14.793639-05
g3595vjitz596wjpaiiol9bakppfln11	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:35:43.277562-05
m5f82nla7p06pi7tout7zyivr6wow2r7	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:36:29.383827-05
7ia8dhp6ue3limoknfjzey4pfv402fyk	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:37:26.744555-05
ny9n7kwkid5gfk1qoy7pn7dpyum5jutb	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:38:09.883981-05
8qbu7df11xtou47q2qdxedbpcmbhkf5e	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:38:46.943554-05
zbor24sx9m6d8c82swgh942k1v5j7m33	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:39:24.000867-05
x1xflaia58n7nipn1b2ztsrsothubucm	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:39:45.326922-05
ia53qflp723v6dh8xzfpjy5454dgjk6h	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 07:58:42.784719-05
49f0e2oyisst18qibnzgv7nfoa2ih0u9	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:10:15.97021-05
ygbft7nsqom0h2fslnxwd88fpt6b4p5k	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:11:45.930523-05
d151x6ev79lgxu3n07j32t8rvqpv9413	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:12:24.448437-05
ucmb9cd2lkmjsioj7jnpaoc0xwiu7lf4	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:14:28.457877-05
ccnxlpjf429n2s6sh46085n4zlzewoav	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:16:11.268671-05
wid1cnwuwko6s1mavr6qvtl3cha5htzy	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:21:02.080921-05
m909ih6g7ayrun26npdh5ea31owbnd0a	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 08:25:35.74761-05
de4tjim91r54sny0ra0hcxiy4emu1kw1	Y2MyN2NhYzFjNDJiMjQ2ZjFhOTYyMGU4Y2U2MmU0OTM1OTgxM2MwNDp7Il9hdXRoX3VzZXJfaWQiOiIxIiwiX2F1dGhfdXNlcl9iYWNrZW5kIjoiZGphbmdvLmNvbnRyaWIuYXV0aC5iYWNrZW5kcy5Nb2RlbEJhY2tlbmQiLCJfYXV0aF91c2VyX2hhc2giOiIwNDEyY2UxODM4ZDc5YmI4NTdjNjMyNTM1NDM1MGIzMDRjYzZkNjllIn0=	2022-12-22 17:45:45.950739-05
\.


--
-- Data for Name: inbox_chat; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inbox_chat (chat_id, name) FROM stdin;
\.


--
-- Data for Name: inbox_chat_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inbox_chat_members (id, chat_id, user_id) FROM stdin;
\.


--
-- Data for Name: inbox_message; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inbox_message (m_id, time_sent, content, chat_id_id, sender_id) FROM stdin;
\.


--
-- Data for Name: inbox_uuidtaggeditem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.inbox_uuidtaggeditem (id, object_id, content_type_id, tag_id) FROM stdin;
\.


--
-- Data for Name: journeys_journey; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.journeys_journey (id, name, description, media, video) FROM stdin;
1	Relationships and Social Interaction	We’ve evolved to be very social beings. Historically an individual’s very survival depended on his ability get along with a group. Today we might be able to survive independently but a major driver of happiness are the relationships we nurture. Similarly, it’s remarkable how taking the time to engage with a co-worker or having a warm interaction with the cashier at the grocery store can elevate our mood.		
2	Sean's Journey!	Welcome to Thrive Sean\r\n\r\nThanks so much for choosing to try the App. I really hope enjoy it and find it helpful. The idea is that we will give you a quest to complete each day. You can usually choose between two quests. The plan is that if you consistently do these activities, they will reinforce habits that contribute to higher levels of happiness. We’ll repeat the same quest often to help reinforce certain habits. You can also always choose to do extra quests by going into the Quest playground. Let’s get started and have fun with it!		
3	Empathy	Empathy is about intently listening, relating to others, and putting yourself in someone else’s shoes. It is about trying to understand and feel what someone else feels. Empathy can contribute to happiness in a number of ways. It helps you feel more connected to others and strengthens relationships. It helps resolve conflicts. It can also make people more open to new insights. Showing someone else empathy contributes to the other person’s happiness. Making others happy is an excellent way to make yourself happy. Furthermore, when we show others empathy, their resulting positive feelings improves how they treat us causing a virtuous cycle.		
4	Gratitude	We naturally pay attention to threats and problems in our lives. From an evolutionary perspective we needed to pay attention to the saber tooth tiger to avoid being eaten. Now, for most of us the tiger is gone but our brains are still hardwired to focus on things that are wrong in our lives. Training ourselves to also pay proper attention and to enjoy things that are going well improves our happiness and allows to get more out of our day-to-day experience.		
5	Welcome Journey	Welcome to Thrive. Quests are daily challenges or activities. A journey is a collection of several quests. They are usually organized around a central theme or objective. For example, you could do a journey to practice gratitude or a journey to work on your daily productivity. This is your first journey and will have simpler quests to get you into the swing of things. Later as we get to know you we can tailor the experience specially for you and you can also choose Journeys that appeal to you. Let’s get started with your first Journey which has 8 quests to complete.		
\.


--
-- Data for Name: journeys_journey_quests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.journeys_journey_quests (id, "order", journey_id, quest_id) FROM stdin;
1	1	1	18
2	2	1	19
3	3	1	5
4	4	1	4
5	1	2	8
6	2	2	20
7	3	2	7
8	4	2	6
9	5	2	22
10	6	2	21
11	1	3	10
12	2	3	19
13	3	3	9
14	4	3	19
15	1	4	22
16	2	4	21
17	3	4	14
18	4	4	20
19	5	4	13
20	6	4	21
21	7	4	12
22	8	4	22
23	9	4	11
24	1	5	22
25	2	5	21
26	3	5	20
27	4	5	19
28	5	5	18
29	6	5	17
30	7	5	16
31	8	5	15
\.


--
-- Data for Name: journeys_quest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.journeys_quest (id, name, description, media, video, survey_question, estimated_time, difficulty) FROM stdin;
1	Strike up a Conversation	"Start a conversation with someone you might not usually chat with. This can be your Uber driver, a cashier, or someone at work. It can be simple as asking how their day is going or making some small joke to engage with the person.\r\nGive it a shot. These little interactions can have a big impact on your mood and you might just impact someone else’s day while you’re at it.\r\n\r\nCome back here and write about your experience."			Did This come naturally to you or did you feel a little bit nervous about this quest?	3	8
2	Kindness: Through Giving	"Spend $10 or $20 on someone else. This can be whatever you like. Be creative and have fun with it. You can buy a friend a drink. Buy a stranger coffee. Treat a colleague to lunch. Buy food for a homeless person. Pick up some groceries for your mom. Buy flowers for someone. Coming up with how to spend the money is part of the fun.\r\n\r\nIn a study some university students were given $20 and told to spend the money on themselves. Another group was given $20 and told to spend it on others. The group that spent the money on others reported being happier. If they say money can’t buy happiness perhaps spending it on others is the secret.\r\n\r\nWrite down here, what you gave, who you gave it to and how you felt about the experience."				15	8
3	Being Alert to High Quality Connections	"Take notice of high quality connections that you have with other people over the course of the day. You can tell it’s a high quality connection when you can sense a vitality and aliveness in the interaction or you feel you really understood another person or were understood by them. This can happen with people close to you or even with complete strangers.\r\n\r\nNotice the connections while they’re happening, savor them, remember them, and later write down a description of the event and why it felt meaningful.\r\n\r\nFeeling connected to other people is really at the core of our happiness. We can help ourselves by both putting in the requisite effort to make connections for ourselves while contributing the same benefit to others and by being mindful to properly appreciate and savor the connections as they happen.\r\n\r\nCome back here after you’ve had one or two of these interactions and write about the experience."			Did you notice a positive interaction that you might have otherwise taken for granted?	7	6
4	Remember a time You Felt Connected	"Think of a time you felt especially connected with another person. Think a specific place and time and experience where you felt a real bond with someone else.\r\n\r\nWrite about what happened with the experience and how you felt and what made you feel so close to the other person.\r\n\r\nFeeling connected to others is a fundamental psychological need. When we feel rejected or alone when tend to focus on satisfying our own needs rather than tending to others. In turns out that focusing on others with kindness and compassion rather than ourselves makes us a lot happier. This exercise is intended to cultivate the drive or motivation to have more bonding experiences."				5	5
5	Organize a Dinner	"Send out an e-mail, a text or make a call proposing and scheduling a dinner with a good friend or group of friends. It can be inviting them to your home or it can be to a restaurant it doesn’t matter. The goal is simply to spend time with a person or people you care about. Suggest a place and time and make the concrete plan.\r\n\r\nSpending time with people we care about is such key driver of happiness. Unfortunately, we often get busy and neglect this important part of our lives.\r\n\r\nWrite down here if you made the effort to invite a friend. How do you feel about it?"				4	6
6	Sean Makes his Bed a Third Time	Good stuff Sean Making it this far! Let's do it again. 3 Times get you well on your way to building that habit.			Do You want to Keeping Doing the Making your Bed Quest for a few more Days Or would you prefer to move on to a different Quest?	3	3
7	Sean Makes the Bed Again!	Great Work Sean! Let's turn this into a sustainable habit. Let's make the bed again and be one step closer to forming a habit. Give it a go and let me know how you feel about it.				3	3
8	Make Your Bed	"Starting the day by making your bed helps set your day up for success. It’s a simple thing to send us in the right direction. Watch the video below: Admiral McRaven explains the idea well. After watching the video make your bed. And write below how you feel. Sounds simple but let’s do it!\r\n\r\nGo to a web browser and enter the URL: t.ly/EBdU"			Before doing this quest, did you regularly make your bed? Do you plan to make your bed regularly now?	2	3
9	Take the other Person’s Perspective	"Think of an instance where you feel someone was speaking or behaving unreasonably with you. It can be meaningful or a relatively insignificant interaction. It doesn’t matter. \r\n\r\nVery briefly describe the person’s actions or words.\r\n\r\nNow try imagine the situation from the other person’s perspective:\r\n\r\nWhy was the person behaving or speaking the way that they were?\r\nHow did they feel?\r\nHow were they being impacted by the situation?\r\nWhat reasons might make the other person’s position more reasonable?\r\n\r\nIn general in life when we don’t like other people’s behavior it’s helpful to step back and consider maybe there’s an alternative explanation for someone’s behavior besides them being a jerk. There is a natural tendency to underestimate the influence of the situation on a person’s behavior and overestimate the influence of their personal traits. When we try to better understand other peoples’ perspective, we get less upset with undesirable behavior which is an end in itself. We also tend to respond more kindly which in turn inspires a better response causing a virtuous cycle. Give the exercise a shot and help strengthen your empathy muscle.\r\n\r\nLet me know how it went."				8	7
10	Imagine you magically became someone else	"Imagine you magically became someone else. Imagine, you magically jumped into the body and life of this person. It can be someone you know or a complete stranger you see on the street. What's does it feel like to be that person? What's their life like? Why do they dress that way? Is there life interesting or exciting? Describe what it’s like to be this person and how you felt doing this exercise in writing. The purpose of the exercise is to strengthen your capacity for empathy. \r\n\r\nYour ability to feel what other people feel can make you feel more connected with others around you. You make other people feel good and feel good about you when you show you understand them and even share in their emotions. You feeling more connected can increase your happiness. Similarly, when you show people empathy their resulting good feelings towards you will cause them to interact with you in a more positive way. This can cause a virtuous cycle of happiness. Empathy is a really powerful skill. It’s worth practicing and strengthening. Give it a shot!"				8	7
18	Call a Good Friend	Call a good friend who you haven’t spoken to in over a month.\r\nOur social interactions are a major key to our happiness. Yet as we get busy it’s easy to neglect that critical part of our lives. Pick someone you’ve been meaning to check in on or get back in touch with and give them a ring. \r\n\r\nWhen you’re done, come back here and tell me about your experience.				10	4
11	Gratitude Letter	"Think of someone you are extremely grateful towards but never fully told about your feelings. Then write a letter to them expressing your gratitude and what they meant to you and your life. Finally schedule a time to meet the person for a meal or a drink and read them the letter in person.\r\n\r\nThis quest is a difficult one because expressing true gratitude makes us emotionally vulnerable. It’s also one of the most powerful quests and tends to have a strong impact on both the person writing the letter and the person hearing or receiving it. \r\n\r\nI strongly recommend that you follow through and schedule a time to read the person your letter. However just the writing of the letter itself is very worthwhile experience.\r\n\r\nGive it a try you won’t be sorry you did.\r\n\r\nYou can paste a copy of the letter here if you like and let me know how the experience went."			Did you contact your person to set a time to read the letter?	30	10
12	Create a List of Everything you’ve done so Far	"Write down all of your experiences or accomplishments big and small. Include projects you’ve started but haven’t completed, cool places you’ve traveled to, friends you’ve made, people you’ve helped, businesses you’ve dabbled in, arts projects, physical efforts or sports. Don’t think too hard. Just take 5-10 minutes and write down anything that comes to mind. If you get stuck early on call and ask a good friend. \r\n\r\nSee if you surprise yourself with how much cool stuff you’ve done. Most people are too hard on themselves and don’t give themselves enough credit. You can feel good about having done or attempted many cool things and move away from the negativity of judging everything based on results. Take a moment to savor all the cool stuff you’ve done in your life."				10	7
13	Enjoy it While it Lasts	"Choose an experience, activity, or relationship that may be ending soon. It could be a class you’re taking or a group you’re part of. It could be the summer, you’re enjoying. There’s only a little time left to spend doing this thing or being with this person or people. It’s a chapter of your life that will end soon. Think about why you’re grateful for it.\r\n\r\nThinking about it this way will hopefully make you appreciate the experience more and make more of an effort to maximize the time you have left.\r\n\r\nWrite down what it is that will be ending soon. Why are you grateful to have it in your life."				4	4
14	Imagine How Good Things Might Not Have Happened	"Imagine how a positive event or positive aspect of your life might never have happened or become part of your life. Describe ways in which it is surprising the event even took place. For example, had I been offered a job at one of the places I applied to I might have accepted the job and not worked where I did. That would have cost me several lifelong friends. \r\n\r\nWe tend to make ourselves miserable imagining how we could have avoided bad outcomes or how negative things could have been different. We can make ourselves more grateful and happier when we think about how things could have been worse or how we could have easily missed out on something great. \r\n\r\nBy imagining a world without something or someone we love we can help avoid taking things for granted.\r\n\r\nGive it a shot. What great thing in your life could have easily never happened? How would that have impacted you?"				5	5
15	Drink Water throughout the Day	"Carry water with you everywhere you go today.\r\nIf you have a water bottle, great! If not and you can buy one even as disposable one for the day then go for it.\r\nIf you don’t have a water bottle you can use a glass for the time being. Drink at least one litre (2 big glasses or 2 refills of the water bottle) today. You can drink more but start by committing to a very achievable minimum. You can use your urine as a gauge. Clear urine is an indicator of being properly hydrated. Yellow urine usually means you could be drinking more.\r\nI also recommend drinking some water every time you have a meal or snack.\r\nMost people don’t drink enough water. Staying properly hydrated will improve your health and make you feel better. Water can reduce muscle fatigue and improve muscle performance. Being properly hydrated makes skin look better (After adequate hydration additional water doesn’t help). Water helps your kidneys function properly to cleanse and rid your body of toxins. Being properly hydrated also helps your bowels perform normally. If you replace calorie filled drinks with water it can also help you lose weight.\r\n\r\nThere are numerous health benefits to drinking water regularly. It’s also an opportunity to strengthen your discipline and ability to develop and maintain beneficial habits. Like most habits it gets easier with time and practice.\r\n\r\nGive it a shot today. Keep water with you and drink at least 1 Litre.\r\n\r\nLet me know how much you ended up drinking and how you felt about it."				2	4
16	Cracking the Egg	"Pick one thing that you’ve been meaning to do for a week, a month, a year but seem to keep procrastinating on. It can be something small and silly or a big project. Write down what the task or project is. Also write down what the very first step is in completing your task or achieving the goal.  Today, take the first step in getting it done. Don’t allow for the excuse that you need a bigger window of time for it. With whatever time you have take at least the first initial step.\r\n\r\nOften getting started is the toughest part. Inertia is very strong. When we’re not doing something we like to keep not doing it. Similarly though, once we get going, momentum is powerful. Often when you take the first step you find yourself wanting to keep working towards a project. We also feel really good when we finally break the pull of procrastination. Crack the egg on something you’ve been neglecting today.\r\n\r\nWhat egg did you decide to crack and how did it go?"			Once you started your project did you end up spending more time on than you planned?	30	8
17	Start the Day Singing	"Pick a song you like. Look up the song on YouTube with lyrics and sing along. Don’t spend more than a couple minutes choosing the song. Ideally shoot for something upbeat. Sing as loud as you can or feel comfortable with. Maybe stop short of disturbing the neighbors. Part of the exercise is letting go of inhibition so really belt out the tune. If you dance while singing it’s even better. Some people like to do this quest in the shower. Or If you like you can do this quest with a partner.\r\n\r\nThere are a few purposes to this exercise. Movement, and music are proven mood elevators. Similarly, starting the day with enthusiasm positively colours our perception of subsequent events. Have fun with it!\r\n\r\nHere are a couple song suggestions: Ain’t no Mountain High Enough by Marvin Gaye or Total Eclipse of the Heart by Bonnie Tyler. Of course, feel free to choose whatever song works for you."			What song did you choose?	5	3
19	Ask Someone How They're Doing and Really Mean it	"Pick someone today and when you speak to them ask how they're doing and really mean it.  If they provide a standard ‘I'm doing fine’ tell them, ""I really want to know what's going on. What's doing in your life?"" Then listen very intently to the answer. Give your undivided attention and really try to feel what the other person is feeling. \r\n\r\nThis is for the purpose of practicing empathy. Empathy is your ability to truly put yourself in another person's shoes and feel what they feel.  Increased empathy contributes to your own happiness, the happiness of others around you and strengthens your relationships. Empathy at its best can help you build trust and even love between you and the person you’re empathizing with. Give it a shot! \r\n\r\nAfter completing this quest, come back here and write down how your experience went."				5	5
20	Savoring Walk	"Go for a walk as long or as short as you like. If you can preferably in a park or more nature filled setting. Notice as many pleasant things around you as possible. –The smell of the grass, the sound of dogs barking, the reflection off the snow, the warmth of the sun. Try to really soak and savor these pleasures. If you notice your mind wandering from your present surroundings gently bring your attention back to the present. If it’s impractical to get into nature walking around your block will do. It’s surprising how many lovely things there are in our every day settings once we turn our mind to them.\r\n\r\nSet an alarm on your phone for however long you’d like to engage in this exercise and don’t touch your phone until the alarm goes off. The idea is to be present with your surroundings.\r\n\r\nThis quest checks a lot of boxes. It serves to get us moving and spending time outdoors. It is a gratitude as well as mindfulness exercise. The objective is train ourselves to aim our attention where we choose and to take in all the wonderful things around us rather than taking them for granted or failing to notice them at all.\r\n\r\nAfterwards write down a couple things you noticed or thought about while on the walk."				12	4
21	3 Good Things	"This is a basic gratitude exercise. It’s easy to only pay attention to the challenges and problems in our life because for evolutionary reasons we’re wired to turn our attention to threats. While it’s important to pay attention to address threats, it’s important for our happiness to give proper attention to all the good things happening around us.\r\n\r\nSo for today’s quest list 3 good things that happened in the last 24 hours. It can be anything big or small: an enjoyable conversation you had, getting something knocked off your to-do list, or something funny you heard. \r\n\r\nWhat are three good things from the last 24 hours?"			Was there more that was noteworthy about your day than you at first thought?	5	3
22	Gratitude Journaling	"Write 5 things that you’re grateful for. They can be big or small. They can be something that happened today or something or someone in your life in general. As you remember the positive thing in your life take a moment to savor the good feelings that come with the memory.\r\n\r\nWe naturally pay attention to threats and problems in our lives. From an evolutionary perspective we needed to pay attention to the saber tooth tiger to avoid being eaten. Now, for most of us the tiger is gone but our brains are still hardwired to focus on things that are wrong in our lives. Training ourselves to also pay proper attention and to enjoy things that are going well improves our happiness.\r\n\r\nThis assignment is going to come up multiple times. It takes repetition to train and maintain the habit of providing due focus to all the positive things in our lives. Here are some general guidelines:\r\n\r\nBe as specific as possible. If you’re grateful for a person in your life, what is it about the person? \r\n\r\nBe personal. Focusing on people and their actions is more impactful than focusing on things.\r\n\r\nSavour surprises. Make note of positive things you didn’t anticipate.\r\n\r\nYou can be grateful for negative things avoided to.\r\n\r\nMix it up. When you do this quest again. If you repeat some of the same things or people focus on a different aspect or detail."			Did this quest cause you to appreciate something you normally take for granted?	7	8
\.


--
-- Data for Name: journeys_submittedjourney; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.journeys_submittedjourney (id, name, description, approved, media, email, user_name) FROM stdin;
\.


--
-- Data for Name: journeys_submittedquest; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.journeys_submittedquest (id, name, description, "order", media, survey_question, approved, email, user_name, journey_id) FROM stdin;
\.


--
-- Data for Name: progress_progress; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.progress_progress (id, complete_time, progress, journey_id, quest_id, user_id) FROM stdin;
1	2022-12-08 09:00:09.714752-05	1	5	22	2
2	2022-12-08 09:40:41.989818-05	1	5	20	2
\.


--
-- Data for Name: progress_streaks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.progress_streaks (user_id, streak, last_logged) FROM stdin;
2	1	2022-12-07 19:00:00-05
\.


--
-- Data for Name: questdata_questfeedback; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.questdata_questfeedback (id, answer, quest_rating, feeling_rating, survey_answer, submit_time, quest_id, user_id) FROM stdin;
1	yellow	8	5		2022-12-08 09:00:09.798336-05	22	2
2		5	5		2022-12-08 09:40:42.072257-05	20	2
\.


--
-- Data for Name: survey_survey; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.survey_survey (id, name, description) FROM stdin;
1	Interest Survey	Welcome to our user interest survey! At Thrive, we aim to make this app as meaningful for our users as possible, and by filling out this survey you can help us steer your experience in the right direction!
\.


--
-- Data for Name: survey_survey_questions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.survey_survey_questions (id, survey_id, surveyquestion_id) FROM stdin;
3	1	5
\.


--
-- Data for Name: survey_surveyquestion; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.survey_surveyquestion (id, question) FROM stdin;
1	Welcome to our user interest survey! At Thrive, we aim to make this app as meaningful for our users as possible, and by filling out this survey you can help us steer your experience in the right direc
3	Would you be interested in learning more about gratitude techniques?
4	What types of habits are you interested in building, if any?
5	Do you feel like you practice enough self care? Why or why not?
6	Finally, if you had to list them out, what are your interests while using this app? Please type your answer out as a list of words (ex. gratitude, selfcare, mindfulness)
7	How would you rate the overall difficulty of the Journeys and Quests you've accomplished?
\.


--
-- Data for Name: surveydata_surveyfeedback; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.surveydata_surveyfeedback (id, user_id, survey_id, survey_question_id, survey_answer, submit_time) FROM stdin;
\.


--
-- Data for Name: taggit_tag; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.taggit_tag (id, name, slug) FROM stdin;
1	gratitude	gratitude
2	mindfulness	mindfulness
3	self care	self-care
4	self	self
5	care	care
\.


--
-- Data for Name: taggit_taggeditem; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.taggit_taggeditem (id, object_id, content_type_id, tag_id) FROM stdin;
2	1	27	4
3	1	27	5
4	2	27	1
5	2	27	3
6	3	27	2
7	4	27	1
8	5	27	1
9	5	27	2
10	5	27	3
\.


--
-- Data for Name: users_buddy_request; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_buddy_request (id, from_user_id, to_user_id) FROM stdin;
\.


--
-- Data for Name: users_user; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_user (id, last_login, is_superuser, first_name, last_name, is_staff, is_active, date_joined, username, email, password, expo_token) FROM stdin;
2	\N	f			f	t	2022-12-08 08:59:14.666309-05	bellwoods_test	bellwood@email	pbkdf2_sha256$180000$P1E7asrHihMD$n7wgLsCRjur31Bqx9gBZAIheeUcGdgJgmsqTla44fPQ=	\N
1	2022-12-08 17:45:45.948063-05	t			t	t	2022-12-08 07:34:01.380563-05	admin	bellwoodspw@gmail.com	pbkdf2_sha256$180000$GiUy32whjlGk$Rtk36/Wi7mo5bKsxxhehlo5anOO+FcnsYNkcPgAAIOw=	\N
\.


--
-- Data for Name: users_user_active_journeys; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_user_active_journeys (id, user_id, journey_id) FROM stdin;
1	2	5
\.


--
-- Data for Name: users_user_buddy; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_user_buddy (id, from_user_id, to_user_id) FROM stdin;
\.


--
-- Data for Name: users_user_groups; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_user_groups (id, user_id, group_id) FROM stdin;
\.


--
-- Data for Name: users_user_user_permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_user_user_permissions (id, user_id, permission_id) FROM stdin;
\.


--
-- Data for Name: users_usermeta; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users_usermeta (id, firstname, lastname, age, sex, pref_alert_time, user_id) FROM stdin;
1	Bellwoods	Test	30	M	09:00:00	2
\.


--
-- Name: auth_group_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_group_id_seq', 1, false);


--
-- Name: auth_group_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_group_permissions_id_seq', 1, false);


--
-- Name: auth_permission_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.auth_permission_id_seq', 104, true);


--
-- Name: django_admin_log_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_admin_log_id_seq', 50, true);


--
-- Name: django_content_type_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_content_type_id_seq', 32, true);


--
-- Name: django_migrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.django_migrations_id_seq', 33, true);


--
-- Name: inbox_chat_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.inbox_chat_members_id_seq', 1, false);


--
-- Name: inbox_uuidtaggeditem_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.inbox_uuidtaggeditem_id_seq', 1, false);


--
-- Name: journeys_journey_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.journeys_journey_id_seq', 5, true);


--
-- Name: journeys_journey_quests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.journeys_journey_quests_id_seq', 31, true);


--
-- Name: journeys_quest_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.journeys_quest_id_seq', 22, true);


--
-- Name: journeys_submittedjourney_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.journeys_submittedjourney_id_seq', 1, false);


--
-- Name: journeys_submittedquest_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.journeys_submittedquest_id_seq', 1, false);


--
-- Name: progress_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.progress_progress_id_seq', 2, true);


--
-- Name: questdata_questfeedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.questdata_questfeedback_id_seq', 2, true);


--
-- Name: survey_survey_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.survey_survey_id_seq', 1, true);


--
-- Name: survey_survey_questions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.survey_survey_questions_id_seq', 5, true);


--
-- Name: survey_surveyquestion_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.survey_surveyquestion_id_seq', 7, true);


--
-- Name: surveydata_surveyfeedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.surveydata_surveyfeedback_id_seq', 1, false);


--
-- Name: taggit_tag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.taggit_tag_id_seq', 5, true);


--
-- Name: taggit_taggeditem_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.taggit_taggeditem_id_seq', 10, true);


--
-- Name: users_buddy_request_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_buddy_request_id_seq', 1, false);


--
-- Name: users_user_active_journeys_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_user_active_journeys_id_seq', 1, true);


--
-- Name: users_user_buddy_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_user_buddy_id_seq', 1, false);


--
-- Name: users_user_groups_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_user_groups_id_seq', 1, false);


--
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_user_id_seq', 2, true);


--
-- Name: users_user_user_permissions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_user_user_permissions_id_seq', 1, false);


--
-- Name: users_usermeta_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_usermeta_id_seq', 1, true);


--
-- Name: auth_group auth_group_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group
    ADD CONSTRAINT auth_group_name_key UNIQUE (name);


--
-- Name: auth_group_permissions auth_group_permissions_group_id_permission_id_0cd325b0_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_group_id_permission_id_0cd325b0_uniq UNIQUE (group_id, permission_id);


--
-- Name: auth_group_permissions auth_group_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_pkey PRIMARY KEY (id);


--
-- Name: auth_group auth_group_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group
    ADD CONSTRAINT auth_group_pkey PRIMARY KEY (id);


--
-- Name: auth_permission auth_permission_content_type_id_codename_01ab375a_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_content_type_id_codename_01ab375a_uniq UNIQUE (content_type_id, codename);


--
-- Name: auth_permission auth_permission_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_pkey PRIMARY KEY (id);


--
-- Name: authtoken_token authtoken_token_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.authtoken_token
    ADD CONSTRAINT authtoken_token_pkey PRIMARY KEY (key);


--
-- Name: authtoken_token authtoken_token_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.authtoken_token
    ADD CONSTRAINT authtoken_token_user_id_key UNIQUE (user_id);


--
-- Name: django_admin_log django_admin_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_pkey PRIMARY KEY (id);


--
-- Name: django_content_type django_content_type_app_label_model_76bd3d3b_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_content_type
    ADD CONSTRAINT django_content_type_app_label_model_76bd3d3b_uniq UNIQUE (app_label, model);


--
-- Name: django_content_type django_content_type_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_content_type
    ADD CONSTRAINT django_content_type_pkey PRIMARY KEY (id);


--
-- Name: django_migrations django_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_migrations
    ADD CONSTRAINT django_migrations_pkey PRIMARY KEY (id);


--
-- Name: django_session django_session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_session
    ADD CONSTRAINT django_session_pkey PRIMARY KEY (session_key);


--
-- Name: inbox_chat_members inbox_chat_members_chat_id_user_id_214e3b72_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat_members
    ADD CONSTRAINT inbox_chat_members_chat_id_user_id_214e3b72_uniq UNIQUE (chat_id, user_id);


--
-- Name: inbox_chat_members inbox_chat_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat_members
    ADD CONSTRAINT inbox_chat_members_pkey PRIMARY KEY (id);


--
-- Name: inbox_chat inbox_chat_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat
    ADD CONSTRAINT inbox_chat_pkey PRIMARY KEY (chat_id);


--
-- Name: inbox_message inbox_message_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_message
    ADD CONSTRAINT inbox_message_pkey PRIMARY KEY (m_id);


--
-- Name: inbox_uuidtaggeditem inbox_uuidtaggeditem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_uuidtaggeditem
    ADD CONSTRAINT inbox_uuidtaggeditem_pkey PRIMARY KEY (id);


--
-- Name: journeys_journey journeys_journey_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey
    ADD CONSTRAINT journeys_journey_pkey PRIMARY KEY (id);


--
-- Name: journeys_journey_quests journeys_journey_quests_journey_id_quest_id_order_c44eef3f_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey_quests
    ADD CONSTRAINT journeys_journey_quests_journey_id_quest_id_order_c44eef3f_uniq UNIQUE (journey_id, quest_id, "order");


--
-- Name: journeys_journey_quests journeys_journey_quests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey_quests
    ADD CONSTRAINT journeys_journey_quests_pkey PRIMARY KEY (id);


--
-- Name: journeys_quest journeys_quest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_quest
    ADD CONSTRAINT journeys_quest_pkey PRIMARY KEY (id);


--
-- Name: journeys_submittedjourney journeys_submittedjourney_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_submittedjourney
    ADD CONSTRAINT journeys_submittedjourney_pkey PRIMARY KEY (id);


--
-- Name: journeys_submittedquest journeys_submittedquest_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_submittedquest
    ADD CONSTRAINT journeys_submittedquest_pkey PRIMARY KEY (id);


--
-- Name: progress_progress progress_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_progress
    ADD CONSTRAINT progress_progress_pkey PRIMARY KEY (id);


--
-- Name: progress_streaks progress_streaks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_streaks
    ADD CONSTRAINT progress_streaks_pkey PRIMARY KEY (user_id);


--
-- Name: questdata_questfeedback questdata_questfeedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questdata_questfeedback
    ADD CONSTRAINT questdata_questfeedback_pkey PRIMARY KEY (id);


--
-- Name: questdata_questfeedback questdata_questfeedback_user_id_quest_id_submit__be78059b_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questdata_questfeedback
    ADD CONSTRAINT questdata_questfeedback_user_id_quest_id_submit__be78059b_uniq UNIQUE (user_id, quest_id, submit_time);


--
-- Name: survey_survey survey_survey_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey
    ADD CONSTRAINT survey_survey_pkey PRIMARY KEY (id);


--
-- Name: survey_survey_questions survey_survey_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey_questions
    ADD CONSTRAINT survey_survey_questions_pkey PRIMARY KEY (id);


--
-- Name: survey_survey_questions survey_survey_questions_survey_id_surveyquestion_bc73f8f5_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey_questions
    ADD CONSTRAINT survey_survey_questions_survey_id_surveyquestion_bc73f8f5_uniq UNIQUE (survey_id, surveyquestion_id);


--
-- Name: survey_surveyquestion survey_surveyquestion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_surveyquestion
    ADD CONSTRAINT survey_surveyquestion_pkey PRIMARY KEY (id);


--
-- Name: surveydata_surveyfeedback surveydata_surveyfeedbac_user_id_survey_id_survey_36f3fd9d_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback
    ADD CONSTRAINT surveydata_surveyfeedbac_user_id_survey_id_survey_36f3fd9d_uniq UNIQUE (user_id, survey_id, survey_question_id, submit_time);


--
-- Name: surveydata_surveyfeedback surveydata_surveyfeedback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback
    ADD CONSTRAINT surveydata_surveyfeedback_pkey PRIMARY KEY (id);


--
-- Name: taggit_tag taggit_tag_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_tag
    ADD CONSTRAINT taggit_tag_name_key UNIQUE (name);


--
-- Name: taggit_tag taggit_tag_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_tag
    ADD CONSTRAINT taggit_tag_pkey PRIMARY KEY (id);


--
-- Name: taggit_tag taggit_tag_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_tag
    ADD CONSTRAINT taggit_tag_slug_key UNIQUE (slug);


--
-- Name: taggit_taggeditem taggit_taggeditem_content_type_id_object_i_4bb97a8e_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_taggeditem
    ADD CONSTRAINT taggit_taggeditem_content_type_id_object_i_4bb97a8e_uniq UNIQUE (content_type_id, object_id, tag_id);


--
-- Name: taggit_taggeditem taggit_taggeditem_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_taggeditem
    ADD CONSTRAINT taggit_taggeditem_pkey PRIMARY KEY (id);


--
-- Name: users_buddy_request users_buddy_request_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_buddy_request
    ADD CONSTRAINT users_buddy_request_pkey PRIMARY KEY (id);


--
-- Name: users_user_active_journeys users_user_active_journeys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_active_journeys
    ADD CONSTRAINT users_user_active_journeys_pkey PRIMARY KEY (id);


--
-- Name: users_user_active_journeys users_user_active_journeys_user_id_journey_id_ccf217a4_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_active_journeys
    ADD CONSTRAINT users_user_active_journeys_user_id_journey_id_ccf217a4_uniq UNIQUE (user_id, journey_id);


--
-- Name: users_user_buddy users_user_buddy_from_user_id_to_user_id_7f3b8a33_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_buddy
    ADD CONSTRAINT users_user_buddy_from_user_id_to_user_id_7f3b8a33_uniq UNIQUE (from_user_id, to_user_id);


--
-- Name: users_user_buddy users_user_buddy_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_buddy
    ADD CONSTRAINT users_user_buddy_pkey PRIMARY KEY (id);


--
-- Name: users_user users_user_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user
    ADD CONSTRAINT users_user_email_key UNIQUE (email);


--
-- Name: users_user_groups users_user_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_groups
    ADD CONSTRAINT users_user_groups_pkey PRIMARY KEY (id);


--
-- Name: users_user_groups users_user_groups_user_id_group_id_b88eab82_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_groups
    ADD CONSTRAINT users_user_groups_user_id_group_id_b88eab82_uniq UNIQUE (user_id, group_id);


--
-- Name: users_user users_user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user
    ADD CONSTRAINT users_user_pkey PRIMARY KEY (id);


--
-- Name: users_user_user_permissions users_user_user_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_user_permissions
    ADD CONSTRAINT users_user_user_permissions_pkey PRIMARY KEY (id);


--
-- Name: users_user_user_permissions users_user_user_permissions_user_id_permission_id_43338c45_uniq; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_user_permissions
    ADD CONSTRAINT users_user_user_permissions_user_id_permission_id_43338c45_uniq UNIQUE (user_id, permission_id);


--
-- Name: users_user users_user_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user
    ADD CONSTRAINT users_user_username_key UNIQUE (username);


--
-- Name: users_usermeta users_usermeta_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_usermeta
    ADD CONSTRAINT users_usermeta_pkey PRIMARY KEY (id);


--
-- Name: users_usermeta users_usermeta_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_usermeta
    ADD CONSTRAINT users_usermeta_user_id_key UNIQUE (user_id);


--
-- Name: auth_group_name_a6ea08ec_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_name_a6ea08ec_like ON public.auth_group USING btree (name varchar_pattern_ops);


--
-- Name: auth_group_permissions_group_id_b120cbf9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_permissions_group_id_b120cbf9 ON public.auth_group_permissions USING btree (group_id);


--
-- Name: auth_group_permissions_permission_id_84c5c92e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_group_permissions_permission_id_84c5c92e ON public.auth_group_permissions USING btree (permission_id);


--
-- Name: auth_permission_content_type_id_2f476e4b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_permission_content_type_id_2f476e4b ON public.auth_permission USING btree (content_type_id);


--
-- Name: authtoken_token_key_10f0b77e_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX authtoken_token_key_10f0b77e_like ON public.authtoken_token USING btree (key varchar_pattern_ops);


--
-- Name: django_admin_log_content_type_id_c4bce8eb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_admin_log_content_type_id_c4bce8eb ON public.django_admin_log USING btree (content_type_id);


--
-- Name: django_admin_log_user_id_c564eba6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_admin_log_user_id_c564eba6 ON public.django_admin_log USING btree (user_id);


--
-- Name: django_session_expire_date_a5c62663; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_session_expire_date_a5c62663 ON public.django_session USING btree (expire_date);


--
-- Name: django_session_session_key_c0390e0f_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX django_session_session_key_c0390e0f_like ON public.django_session USING btree (session_key varchar_pattern_ops);


--
-- Name: inbox_chat_members_chat_id_d7038a1a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_chat_members_chat_id_d7038a1a ON public.inbox_chat_members USING btree (chat_id);


--
-- Name: inbox_chat_members_user_id_f360f638; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_chat_members_user_id_f360f638 ON public.inbox_chat_members USING btree (user_id);


--
-- Name: inbox_message_chat_id_id_a3c3087b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_message_chat_id_id_a3c3087b ON public.inbox_message USING btree (chat_id_id);


--
-- Name: inbox_message_sender_id_6a2d4e8a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_message_sender_id_6a2d4e8a ON public.inbox_message USING btree (sender_id);


--
-- Name: inbox_uuidtaggeditem_content_type_id_168b0958; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_uuidtaggeditem_content_type_id_168b0958 ON public.inbox_uuidtaggeditem USING btree (content_type_id);


--
-- Name: inbox_uuidtaggeditem_object_id_995607e9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_uuidtaggeditem_object_id_995607e9 ON public.inbox_uuidtaggeditem USING btree (object_id);


--
-- Name: inbox_uuidtaggeditem_tag_id_be343e5c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX inbox_uuidtaggeditem_tag_id_be343e5c ON public.inbox_uuidtaggeditem USING btree (tag_id);


--
-- Name: journeys_journey_quests_journey_id_a287b024; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journeys_journey_quests_journey_id_a287b024 ON public.journeys_journey_quests USING btree (journey_id);


--
-- Name: journeys_journey_quests_quest_id_e0332059; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journeys_journey_quests_quest_id_e0332059 ON public.journeys_journey_quests USING btree (quest_id);


--
-- Name: journeys_submittedquest_journey_id_257495dc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX journeys_submittedquest_journey_id_257495dc ON public.journeys_submittedquest USING btree (journey_id);


--
-- Name: progress_progress_journey_id_477c3832; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX progress_progress_journey_id_477c3832 ON public.progress_progress USING btree (journey_id);


--
-- Name: progress_progress_quest_id_2f31431e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX progress_progress_quest_id_2f31431e ON public.progress_progress USING btree (quest_id);


--
-- Name: progress_progress_user_id_542208e4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX progress_progress_user_id_542208e4 ON public.progress_progress USING btree (user_id);


--
-- Name: questdata_questfeedback_quest_id_9bda79b3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX questdata_questfeedback_quest_id_9bda79b3 ON public.questdata_questfeedback USING btree (quest_id);


--
-- Name: questdata_questfeedback_user_id_4286988d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX questdata_questfeedback_user_id_4286988d ON public.questdata_questfeedback USING btree (user_id);


--
-- Name: survey_survey_questions_survey_id_687ad9e1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX survey_survey_questions_survey_id_687ad9e1 ON public.survey_survey_questions USING btree (survey_id);


--
-- Name: survey_survey_questions_surveyquestion_id_0d38befd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX survey_survey_questions_surveyquestion_id_0d38befd ON public.survey_survey_questions USING btree (surveyquestion_id);


--
-- Name: surveydata_surveyfeedback_survey_id_39d647ac; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX surveydata_surveyfeedback_survey_id_39d647ac ON public.surveydata_surveyfeedback USING btree (survey_id);


--
-- Name: surveydata_surveyfeedback_survey_question_id_aa2c368d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX surveydata_surveyfeedback_survey_question_id_aa2c368d ON public.surveydata_surveyfeedback USING btree (survey_question_id);


--
-- Name: surveydata_surveyfeedback_user_id_fae2918a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX surveydata_surveyfeedback_user_id_fae2918a ON public.surveydata_surveyfeedback USING btree (user_id);


--
-- Name: taggit_tag_name_58eb2ed9_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_tag_name_58eb2ed9_like ON public.taggit_tag USING btree (name varchar_pattern_ops);


--
-- Name: taggit_tag_slug_6be58b2c_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_tag_slug_6be58b2c_like ON public.taggit_tag USING btree (slug varchar_pattern_ops);


--
-- Name: taggit_taggeditem_content_type_id_9957a03c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_taggeditem_content_type_id_9957a03c ON public.taggit_taggeditem USING btree (content_type_id);


--
-- Name: taggit_taggeditem_content_type_id_object_id_196cc965_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_taggeditem_content_type_id_object_id_196cc965_idx ON public.taggit_taggeditem USING btree (content_type_id, object_id);


--
-- Name: taggit_taggeditem_object_id_e2d7d1df; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_taggeditem_object_id_e2d7d1df ON public.taggit_taggeditem USING btree (object_id);


--
-- Name: taggit_taggeditem_tag_id_f4f5b767; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX taggit_taggeditem_tag_id_f4f5b767 ON public.taggit_taggeditem USING btree (tag_id);


--
-- Name: users_buddy_request_from_user_id_a0a339bd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_buddy_request_from_user_id_a0a339bd ON public.users_buddy_request USING btree (from_user_id);


--
-- Name: users_buddy_request_to_user_id_98e205d0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_buddy_request_to_user_id_98e205d0 ON public.users_buddy_request USING btree (to_user_id);


--
-- Name: users_user_active_journeys_journey_id_56059001; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_active_journeys_journey_id_56059001 ON public.users_user_active_journeys USING btree (journey_id);


--
-- Name: users_user_active_journeys_user_id_d2d6570d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_active_journeys_user_id_d2d6570d ON public.users_user_active_journeys USING btree (user_id);


--
-- Name: users_user_buddy_from_user_id_0bd63341; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_buddy_from_user_id_0bd63341 ON public.users_user_buddy USING btree (from_user_id);


--
-- Name: users_user_buddy_to_user_id_41a97c80; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_buddy_to_user_id_41a97c80 ON public.users_user_buddy USING btree (to_user_id);


--
-- Name: users_user_email_243f6e77_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_email_243f6e77_like ON public.users_user USING btree (email varchar_pattern_ops);


--
-- Name: users_user_groups_group_id_9afc8d0e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_groups_group_id_9afc8d0e ON public.users_user_groups USING btree (group_id);


--
-- Name: users_user_groups_user_id_5f6f5a90; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_groups_user_id_5f6f5a90 ON public.users_user_groups USING btree (user_id);


--
-- Name: users_user_user_permissions_permission_id_0b93982e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_user_permissions_permission_id_0b93982e ON public.users_user_user_permissions USING btree (permission_id);


--
-- Name: users_user_user_permissions_user_id_20aca447; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_user_permissions_user_id_20aca447 ON public.users_user_user_permissions USING btree (user_id);


--
-- Name: users_user_username_06e46fe6_like; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_user_username_06e46fe6_like ON public.users_user USING btree (username varchar_pattern_ops);


--
-- Name: auth_group_permissions auth_group_permissio_permission_id_84c5c92e_fk_auth_perm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissio_permission_id_84c5c92e_fk_auth_perm FOREIGN KEY (permission_id) REFERENCES public.auth_permission(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: auth_group_permissions auth_group_permissions_group_id_b120cbf9_fk_auth_group_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_group_permissions
    ADD CONSTRAINT auth_group_permissions_group_id_b120cbf9_fk_auth_group_id FOREIGN KEY (group_id) REFERENCES public.auth_group(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: auth_permission auth_permission_content_type_id_2f476e4b_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auth_permission
    ADD CONSTRAINT auth_permission_content_type_id_2f476e4b_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: authtoken_token authtoken_token_user_id_35299eff_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.authtoken_token
    ADD CONSTRAINT authtoken_token_user_id_35299eff_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: django_admin_log django_admin_log_content_type_id_c4bce8eb_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_content_type_id_c4bce8eb_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: django_admin_log django_admin_log_user_id_c564eba6_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.django_admin_log
    ADD CONSTRAINT django_admin_log_user_id_c564eba6_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_chat_members inbox_chat_members_chat_id_d7038a1a_fk_inbox_chat_chat_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat_members
    ADD CONSTRAINT inbox_chat_members_chat_id_d7038a1a_fk_inbox_chat_chat_id FOREIGN KEY (chat_id) REFERENCES public.inbox_chat(chat_id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_chat_members inbox_chat_members_user_id_f360f638_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_chat_members
    ADD CONSTRAINT inbox_chat_members_user_id_f360f638_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_message inbox_message_chat_id_id_a3c3087b_fk_inbox_chat_chat_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_message
    ADD CONSTRAINT inbox_message_chat_id_id_a3c3087b_fk_inbox_chat_chat_id FOREIGN KEY (chat_id_id) REFERENCES public.inbox_chat(chat_id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_message inbox_message_sender_id_6a2d4e8a_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_message
    ADD CONSTRAINT inbox_message_sender_id_6a2d4e8a_fk_users_user_id FOREIGN KEY (sender_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_uuidtaggeditem inbox_uuidtaggeditem_content_type_id_168b0958_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_uuidtaggeditem
    ADD CONSTRAINT inbox_uuidtaggeditem_content_type_id_168b0958_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: inbox_uuidtaggeditem inbox_uuidtaggeditem_tag_id_be343e5c_fk_taggit_tag_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.inbox_uuidtaggeditem
    ADD CONSTRAINT inbox_uuidtaggeditem_tag_id_be343e5c_fk_taggit_tag_id FOREIGN KEY (tag_id) REFERENCES public.taggit_tag(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: journeys_journey_quests journeys_journey_que_journey_id_a287b024_fk_journeys_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey_quests
    ADD CONSTRAINT journeys_journey_que_journey_id_a287b024_fk_journeys_ FOREIGN KEY (journey_id) REFERENCES public.journeys_journey(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: journeys_journey_quests journeys_journey_quests_quest_id_e0332059_fk_journeys_quest_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_journey_quests
    ADD CONSTRAINT journeys_journey_quests_quest_id_e0332059_fk_journeys_quest_id FOREIGN KEY (quest_id) REFERENCES public.journeys_quest(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: journeys_submittedquest journeys_submittedqu_journey_id_257495dc_fk_journeys_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.journeys_submittedquest
    ADD CONSTRAINT journeys_submittedqu_journey_id_257495dc_fk_journeys_ FOREIGN KEY (journey_id) REFERENCES public.journeys_submittedjourney(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: progress_progress progress_progress_journey_id_477c3832_fk_journeys_journey_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_progress
    ADD CONSTRAINT progress_progress_journey_id_477c3832_fk_journeys_journey_id FOREIGN KEY (journey_id) REFERENCES public.journeys_journey(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: progress_progress progress_progress_quest_id_2f31431e_fk_journeys_quest_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_progress
    ADD CONSTRAINT progress_progress_quest_id_2f31431e_fk_journeys_quest_id FOREIGN KEY (quest_id) REFERENCES public.journeys_quest(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: progress_progress progress_progress_user_id_542208e4_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_progress
    ADD CONSTRAINT progress_progress_user_id_542208e4_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: progress_streaks progress_streaks_user_id_c683f270_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.progress_streaks
    ADD CONSTRAINT progress_streaks_user_id_c683f270_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: questdata_questfeedback questdata_questfeedback_quest_id_9bda79b3_fk_journeys_quest_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questdata_questfeedback
    ADD CONSTRAINT questdata_questfeedback_quest_id_9bda79b3_fk_journeys_quest_id FOREIGN KEY (quest_id) REFERENCES public.journeys_quest(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: questdata_questfeedback questdata_questfeedback_user_id_4286988d_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questdata_questfeedback
    ADD CONSTRAINT questdata_questfeedback_user_id_4286988d_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: survey_survey_questions survey_survey_questi_surveyquestion_id_0d38befd_fk_survey_su; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey_questions
    ADD CONSTRAINT survey_survey_questi_surveyquestion_id_0d38befd_fk_survey_su FOREIGN KEY (surveyquestion_id) REFERENCES public.survey_surveyquestion(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: survey_survey_questions survey_survey_questions_survey_id_687ad9e1_fk_survey_survey_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.survey_survey_questions
    ADD CONSTRAINT survey_survey_questions_survey_id_687ad9e1_fk_survey_survey_id FOREIGN KEY (survey_id) REFERENCES public.survey_survey(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: surveydata_surveyfeedback surveydata_surveyfee_survey_id_39d647ac_fk_survey_su; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback
    ADD CONSTRAINT surveydata_surveyfee_survey_id_39d647ac_fk_survey_su FOREIGN KEY (survey_id) REFERENCES public.survey_survey(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: surveydata_surveyfeedback surveydata_surveyfee_survey_question_id_aa2c368d_fk_survey_su; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback
    ADD CONSTRAINT surveydata_surveyfee_survey_question_id_aa2c368d_fk_survey_su FOREIGN KEY (survey_question_id) REFERENCES public.survey_surveyquestion(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: surveydata_surveyfeedback surveydata_surveyfeedback_user_id_fae2918a_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.surveydata_surveyfeedback
    ADD CONSTRAINT surveydata_surveyfeedback_user_id_fae2918a_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: taggit_taggeditem taggit_taggeditem_content_type_id_9957a03c_fk_django_co; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_taggeditem
    ADD CONSTRAINT taggit_taggeditem_content_type_id_9957a03c_fk_django_co FOREIGN KEY (content_type_id) REFERENCES public.django_content_type(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: taggit_taggeditem taggit_taggeditem_tag_id_f4f5b767_fk_taggit_tag_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.taggit_taggeditem
    ADD CONSTRAINT taggit_taggeditem_tag_id_f4f5b767_fk_taggit_tag_id FOREIGN KEY (tag_id) REFERENCES public.taggit_tag(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_buddy_request users_buddy_request_from_user_id_a0a339bd_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_buddy_request
    ADD CONSTRAINT users_buddy_request_from_user_id_a0a339bd_fk_users_user_id FOREIGN KEY (from_user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_buddy_request users_buddy_request_to_user_id_98e205d0_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_buddy_request
    ADD CONSTRAINT users_buddy_request_to_user_id_98e205d0_fk_users_user_id FOREIGN KEY (to_user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_active_journeys users_user_active_jo_journey_id_56059001_fk_journeys_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_active_journeys
    ADD CONSTRAINT users_user_active_jo_journey_id_56059001_fk_journeys_ FOREIGN KEY (journey_id) REFERENCES public.journeys_journey(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_active_journeys users_user_active_journeys_user_id_d2d6570d_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_active_journeys
    ADD CONSTRAINT users_user_active_journeys_user_id_d2d6570d_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_buddy users_user_buddy_from_user_id_0bd63341_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_buddy
    ADD CONSTRAINT users_user_buddy_from_user_id_0bd63341_fk_users_user_id FOREIGN KEY (from_user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_buddy users_user_buddy_to_user_id_41a97c80_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_buddy
    ADD CONSTRAINT users_user_buddy_to_user_id_41a97c80_fk_users_user_id FOREIGN KEY (to_user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_groups users_user_groups_group_id_9afc8d0e_fk_auth_group_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_groups
    ADD CONSTRAINT users_user_groups_group_id_9afc8d0e_fk_auth_group_id FOREIGN KEY (group_id) REFERENCES public.auth_group(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_groups users_user_groups_user_id_5f6f5a90_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_groups
    ADD CONSTRAINT users_user_groups_user_id_5f6f5a90_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_user_permissions users_user_user_perm_permission_id_0b93982e_fk_auth_perm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_user_permissions
    ADD CONSTRAINT users_user_user_perm_permission_id_0b93982e_fk_auth_perm FOREIGN KEY (permission_id) REFERENCES public.auth_permission(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_user_user_permissions users_user_user_permissions_user_id_20aca447_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_user_user_permissions
    ADD CONSTRAINT users_user_user_permissions_user_id_20aca447_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: users_usermeta users_usermeta_user_id_2486081a_fk_users_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users_usermeta
    ADD CONSTRAINT users_usermeta_user_id_2486081a_fk_users_user_id FOREIGN KEY (user_id) REFERENCES public.users_user(id) DEFERRABLE INITIALLY DEFERRED;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT ALL ON SCHEMA public TO PUBLIC;


--
-- PostgreSQL database dump complete
--

