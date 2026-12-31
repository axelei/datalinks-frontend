import {useAppSelector} from "../hooks.ts";
import {ReactNode, useEffect, useState} from 'react';
import {useLocation} from "react-router-dom";
import '../css/PageComponent.css';
import Typography from "@mui/material/Typography";
import {formatDate, log} from "../service/Common.ts";
import PageContentComponent from "../components/PageContentComponent.tsx";
import {Edit} from "../model/page/Edit.ts";
import {t} from "i18next";
import {fetchEdit} from "../service/EditService.ts";

export default function EditComponent(): ReactNode | null {

    const location = useLocation();
    const editId = decodeURIComponent(location.pathname.split('/')[2] ?? '');
    const [edit, setEdit] = useState<Edit>();
    const token = useAppSelector((state) => state.loggedUser.token);

    useEffect(() => {
        log("EditComponent page useEffect");
        const apiResponse = fetchEdit(editId, token);
        apiResponse.then(data => {
            setEdit({...data});
            document.title = import.meta.env.VITE_SITE_TITLE + ' - ' + data.page?.title + " " + t("edit");
            window.scroll(0, 0);
        }).catch((error: Promise<string>) => {
            setEdit(undefined);
            log("Edit fetch failed: " + error);
        });

    }, [location.pathname, editId, token]);

    return (
        <>
            <Typography variant="h2">{edit?.page?.title + t(" from: ") + formatDate(edit?.date)}</Typography>
            <Typography variant="h3">{t("By: ") + (edit?.user?.username || t("Nobody"))}</Typography>
            <PageContentComponent page={{title: edit?.page?.title || "", content : edit?.content || ""}}/>
        </>
    )
}


